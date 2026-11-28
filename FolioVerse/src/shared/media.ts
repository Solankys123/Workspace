export const mediaLimits = {
  image: { count: 8, bytes: 200 * 1024, longestEdge: 1600, totalBytes: 1.5 * 1024 * 1024 },
  logo: { count: 13, bytes: 32 * 1024, longestEdge: 256, totalBytes: 13 * 32 * 1024 },
} as const;

export type AssetKind = keyof typeof mediaLimits;

export function mediaUrl(assetId: string) {
  if (assetId.startsWith('/demo/')) return assetId;
  return '/media/' + encodeURIComponent(assetId);
}
