export const signatureThemeKeys = ['noir', 'swiss', 'atelier', 'index', 'monochrome', 'terminal', 'blur', 'frame', 'gallery', 'minimal'] as const;
export type SignatureTheme = typeof signatureThemeKeys[number];

export function isSignatureTheme(value: string): value is SignatureTheme {
  return signatureThemeKeys.some((key) => key === value);
}

/** Choose the more readable foreground for an owner-selected six-digit accent. */
export function accentForeground(accent: string): '#111111' | '#ffffff' {
  if (!/^#[\da-f]{6}$/i.test(accent)) return '#ffffff';
  const linear = (value: number) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  const rgb = [1, 3, 5].map((offset) => linear(parseInt(accent.slice(offset, offset + 2), 16) / 255));
  const luminance = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  const dark = linear(17 / 255);
  return (luminance + .05) / (dark + .05) > 1.05 / (luminance + .05) ? '#111111' : '#ffffff';
}

export const signatureThemes = [
  { key: 'noir', label: 'Night Console', audience: 'Developers & digital makers', description: 'A midnight workspace, luminous details and a cinematic opening.', tone: 'dark' },
  { key: 'swiss', label: 'Swiss Archive', audience: 'Designers & creative directors', description: 'Oversized typography, precise rules and a confident work archive.', tone: 'light' },
  { key: 'atelier', label: 'Plain Executive', audience: 'Consultants & senior professionals', description: 'Quiet editorial typography and a carefully paced professional story.', tone: 'light' },
  { key: 'index', label: 'Floating Index', audience: 'Product designers & independent makers', description: 'A name-led project index with image previews on focus and hover.', tone: 'light' },
  { key: 'monochrome', label: 'Monochrome', audience: 'Strategists & multidisciplinary creatives', description: 'A graphic black-and-white composition with room for your work.', tone: 'light' },
  { key: 'terminal', label: 'Purple Stack', audience: 'Engineers & technical specialists', description: 'A violet technical canvas, modular skills and expressive project panels.', tone: 'dark' },
  { key: 'blur', label: 'Soft Focus', audience: 'Designers & thoughtful storytellers', description: 'Soft color, crisp type and an airy, centered introduction.', tone: 'light' },
  { key: 'frame', label: 'Creative Frame', audience: 'Studios & visual storytellers', description: 'A bold split composition with a tall, interactive project frame.', tone: 'light' },
  { key: 'gallery', label: 'Gallery', audience: 'Photographers & visual designers', description: 'An image-first exhibition with expressive scale and generous space.', tone: 'light' },
  { key: 'minimal', label: 'Minimum One', audience: 'Focused, independent professionals', description: 'A compact personal introduction and a clean, easy-to-scan work list.', tone: 'light' },
] as const;
