export const mediaLimits = {
  image: { count: 30, bytes: 200 * 1024, longestEdge: 1600, totalBytes: 6 * 1024 * 1024 },
  logo: { count: 13, bytes: 32 * 1024, longestEdge: 256, totalBytes: 13 * 32 * 1024 },
} as const;

export const maximumProjectImages = 8;

export type AssetKind = keyof typeof mediaLimits;

export function mediaUrl(assetId: string) {
  if (assetId.startsWith('/demo/')) return assetId;
  return '/media/' + encodeURIComponent(assetId);
}
