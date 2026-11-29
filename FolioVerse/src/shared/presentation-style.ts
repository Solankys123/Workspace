import type { CSSProperties } from 'react';
import type { PresentationSettings } from './schema';
import { accentForeground } from './signature';

type Surface = 'signature' | 'ultra' | 'case';

export function presentationStyle(settings: PresentationSettings | undefined, surface: Surface): CSSProperties | undefined {
  const accent = settings?.custom?.accent;
  if (!accent || !/^#[\da-f]{6}$/i.test(accent)) return undefined;
  if (surface === 'ultra') return { '--ultra-user-accent': accent } as CSSProperties;
  if (surface === 'signature') return { '--signature-user-accent': accent, '--sig-accent-ink': accentForeground(accent) } as CSSProperties;
  return { '--ultra-user-accent': accent, '--signature-user-accent': accent, '--sig-accent-ink': accentForeground(accent) } as CSSProperties;
}

/** The exact React style-attribute strings, restricted to validated colors. */
export function presentationStyleAttributes(settings?: PresentationSettings): string[] {
  return (['signature', 'ultra', 'case'] as const).flatMap((surface) => {
    const style = presentationStyle(settings, surface);
    return style ? [Object.entries(style).map(([name, value]) => `${name}:${value}`).join(';')] : [];
  });
}
