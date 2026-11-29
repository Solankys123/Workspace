import type { PresentationSettings } from '../../shared/schema';
import './theme-picker.css';

/** A lightweight, original miniature of each composition; no external assets. */
export function ThemePreview({ theme }: { theme: PresentationSettings['theme'] }) {
  return <span className="fv-theme-thumb" data-theme={theme} aria-hidden="true">
    <span className="fv-thumb-nav"><i /><i /><i /></span>
    <span className="fv-thumb-copy"><b>Mira<br />Vale.</b><i /><i /><em /></span>
    {theme === 'noir' && <span className="fv-thumb-room"><i className="fv-thumb-window"/><i className="fv-thumb-lamp"/></span>}
    <span className="fv-thumb-art"><i /><i /><i /></span>
    <span className="fv-thumb-work"><i /><i /><i /></span>
  </span>;
}
