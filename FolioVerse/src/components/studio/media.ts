import { mediaLimits, type AssetKind } from "../../shared/media";

const sourceByteLimit = 20 * 1024 * 1024;

const toWebP = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => {
  canvas.toBlob(resolve, "image/webp", quality);
});

export async function compressImage(file: File, kind: AssetKind) {
  const { bytes, longestEdge } = mediaLimits[kind];
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > sourceByteLimit) {
    throw new Error("Choose a JPEG, PNG, or WebP image no larger than 20 MiB.");
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This browser could not open the image. Try saving it as a different JPEG, PNG, or WebP.");
  }
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { colorSpace: "srgb" });
    if (!context) throw new Error("The browser could not prepare the image.");
    let scale = Math.min(1, longestEdge / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 4; attempt += 1) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.74, 0.60]) {
        const blob = await toWebP(canvas, quality);
        if (blob?.type !== "image/webp") throw new Error("This browser did not produce a WebP image. Try another browser.");
        if (blob.size <= bytes) return blob;
      }
      scale *= 0.76;
    }
    throw new Error(`The image could not be compressed to ${bytes / 1024} KiB. Try a simpler or smaller image.`);
  } finally {
    bitmap.close();
  }
}
