import { ApiError } from "./http";

const maximumDimension = 1600;
const iccFlag = 0x20;
const alphaFlag = 0x10;

type Dimensions = { width: number; height: number };

function invalidImage(): never {
  throw new ApiError(422, "Choose a still WebP image up to 1600 pixels per side, without personal metadata.");
}

export function inspectWebp(bytes: Uint8Array): Dimensions {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const code = (offset: number) => String.fromCharCode(
    bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3],
  );
  const le24 = (offset: number) => bytes[offset] + (bytes[offset + 1] << 8) + (bytes[offset + 2] << 16);
  if (bytes.length < 20 || code(0) !== "RIFF" || code(8) !== "WEBP" ||
      view.getUint32(4, true) + 8 !== bytes.length) invalidImage();

  let declaredSize: Dimensions | undefined;
  let flags = 0;
  let dimensions: Dimensions | undefined;
  let profile = false;
  let lossyAlpha = false;
  let losslessAlpha = false;

  for (let offset = 12; offset < bytes.length;) {
    if (bytes.length - offset < 8 || dimensions) invalidImage();
    const kind = code(offset);
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + length;
    const next = end + (length % 2);
    if (next > bytes.length || (next > end && bytes[end] !== 0)) invalidImage();

    switch (kind) {
      case "VP8X":
        if (offset !== 12 || length !== 10) invalidImage();
        flags = bytes[start];
        if ((flags & ~(iccFlag | alphaFlag)) !== 0 || le24(start + 1) !== 0) invalidImage();
        declaredSize = { width: le24(start + 4) + 1, height: le24(start + 7) + 1 };
        break;
      case "ICCP":
        if (!declaredSize || profile || lossyAlpha || !(flags & iccFlag) ||
            length < 132 || code(start + 36) !== "acsp" || view.getUint32(start, false) !== length) invalidImage();
        profile = true;
        break;
      case "ALPH":
        if (!declaredSize || lossyAlpha || !(flags & alphaFlag) || length < 2) invalidImage();
        // Only defined compression and preprocessing values are accepted.
        if ((bytes[start] & 0xc0) !== 0 || (bytes[start] & 3) > 1 || ((bytes[start] >> 4) & 3) > 1) invalidImage();
        lossyAlpha = true;
        break;
      case "VP8 ": {
        if (length < 11 || (bytes[start] & 1) !== 0 ||
            bytes[start + 3] !== 0x9d || bytes[start + 4] !== 0x01 || bytes[start + 5] !== 0x2a) invalidImage();
        const firstPartition = le24(start) >>> 5;
        if (firstPartition === 0 || firstPartition > length - 10) invalidImage();
        dimensions = { width: view.getUint16(start + 6, true) & 0x3fff, height: view.getUint16(start + 8, true) & 0x3fff };
        break;
      }
      case "VP8L": {
        if (length < 6 || bytes[start] !== 0x2f || lossyAlpha) invalidImage();
        const header = view.getUint32(start + 1, true);
        if ((header >>> 29) !== 0) invalidImage();
        dimensions = { width: (header & 0x3fff) + 1, height: ((header >>> 14) & 0x3fff) + 1 };
        losslessAlpha = Boolean((header >>> 28) & 1);
        break;
      }
      default:
        invalidImage();
    }
    offset = next;
  }

  if (!dimensions || dimensions.width < 1 || dimensions.height < 1 ||
      dimensions.width > maximumDimension || dimensions.height > maximumDimension ||
      (declaredSize && (declaredSize.width !== dimensions.width || declaredSize.height !== dimensions.height ||
        Boolean(flags & alphaFlag) !== (lossyAlpha || losslessAlpha))) ||
      Boolean(flags & iccFlag) !== profile) invalidImage();

  return dimensions;
}
