import { useState } from 'react';
import { essentialThemes, themes } from '../../shared/catalog';
import { signatureThemes } from '../../shared/signature';
import type { PresentationSettings } from '../../shared/schema';
import { ThemePreview } from './ThemePreview';

export function ThemePicker({ theme, onTheme, onRecruiter }: {
  theme: PresentationSettings['theme'];
  onTheme: (theme: PresentationSettings['theme']) => void;
  onRecruiter: () => void;
}) {
  const [collection, setCollection] = useState<'signature' | 'essential'>('signature');
  const selected = themes.find((item) => item.key === theme);
  const options = collection === 'signature' ? signatureThemes : essentialThemes;
  return <section className="fv-theme-picker" aria-label="Portfolio theme collection">
    <header className="fv-theme-picker-heading"><div><p className="fv-hint">Your presentation</p><h3>Make it feel like you.</h3></div><span>Using {selected?.label}</span></header>
    <div className="fv-theme-collections" role="group" aria-label="Theme collections">
      <button type="button" aria-pressed={collection === 'signature'} onClick={() => setCollection('signature')}>Signature · 10</button>
      <button type="button" aria-pressed={collection === 'essential'} onClick={() => setCollection('essential')}>Original · 7</button>
    </div>
    <p className="fv-hint">Choose a composition. Your content stays in place; publish when you’re ready to share the new look.</p>
    <div className="fv-signature-picker-grid">{options.map((item) => <article className="fv-signature-choice" key={item.key} data-selected={theme === item.key}>
      <button type="button" className="fv-signature-select" aria-pressed={theme === item.key} onClick={() => onTheme(item.key)}>
        <ThemePreview theme={item.key} /><span className="fv-signature-choice-title"><strong>{item.label}</strong><span aria-hidden="true">{theme === item.key ? '✓' : '+'}</span></span><small>{item.audience}</small>
      </button>
      <a className="fv-theme-demo-link" href={item.key === 'classic' ? '/demo' : item.key === 'immersive' ? '/demo/immersive' : '/demo/themes/' + item.key} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${item.label} demo in a new tab`}>View full demo<span className="a11y-only"> (new tab)</span></a>
    </article>)}</div>
    <div className="fv-theme-picker-foot"><a href="/themes" target="_blank" rel="noopener noreferrer">Explore the collection<span className="a11y-only"> (new tab)</span></a><button type="button" className="fv-text-button" onClick={onRecruiter}>Preview recruiter view</button></div>
  </section>;
}
