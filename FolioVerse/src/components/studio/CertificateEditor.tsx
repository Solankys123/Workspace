import type { ReactNode } from 'react';
import type { Credential, PortfolioContent } from '../../shared/schema';
import { certificationNameKey, isCertificationGroup, legacyCertifications } from '../../shared/certifications';
import { EditorCard, Field, Reorder, reorder } from './EditorFields';
import '../../styles/certifications.css';

export type UpdatePortfolio = (change: (current: PortfolioContent) => PortfolioContent) => void;

type ImageEditorProps = {
  label: string;
  selection?: Credential['image'];
  setSelection: (image: Credential['image']) => void;
};

function removeLegacy(content: PortfolioContent, name: string): PortfolioContent {
  const keep = (item: string) => certificationNameKey(item) !== certificationNameKey(name);
  return {
    ...content,
    certifications: content.certifications?.filter(keep),
    capabilities: content.capabilities.map((group) => isCertificationGroup(group.label)
      ? { ...group, skills: group.skills.filter(keep) } : group)
      .filter((group) => !isCertificationGroup(group.label) || group.skills.length > 0),
  };
}

export function CertificateEditor({ draft, updateDraft, renderImage }: {
  draft: PortfolioContent;
  updateDraft: UpdatePortfolio;
  renderImage: (props: ImageEditorProps) => ReactNode;
}) {
  const credentials = draft.credentials ?? [];
  const legacy = legacyCertifications(draft);
  const full = credentials.length >= 12;
  const update = (id: string, change: Partial<Credential>) => updateDraft((current) => {
    const original = current.credentials?.find((item) => item.id === id);
    const next = original && change.name !== undefined ? removeLegacy(current, original.name) : current;
    return { ...next, credentials: next.credentials?.map((item) => item.id === id ? { ...item, ...change } : item) };
  });
  const add = (name = 'New certification', fromLegacy = false) => {
    const id = crypto.randomUUID();
    updateDraft((current) => {
      if ((current.credentials?.length ?? 0) >= 12) return current;
      const next = fromLegacy ? removeLegacy(current, name) : current;
      return { ...next, credentials: [...(next.credentials ?? []), { id, name, issuer: '', issued: '', verificationUrl: '' }] };
    });
  };
  return <div className="fv-certificate-editor">
    <p className="fv-hint">Add the certificate name, then an image if you have one. Issuer, date and credential link are optional. Cards appear in About after publishing.</p>
    <Reorder labels={credentials.map(({ name }) => name || 'Certification')} onMove={(from, to) => updateDraft((current) => ({ ...current, credentials: reorder(current.credentials ?? [], from, to) }))} />
    {credentials.map((credential) => <EditorCard key={credential.id} title={credential.name || 'Certification'} onRemove={() => updateDraft((current) => {
      const original = current.credentials?.find((item) => item.id === credential.id);
      const next = original ? removeLegacy(current, original.name) : current;
      return { ...next, credentials: next.credentials?.filter(({ id }) => id !== credential.id) };
    })}>
      <div className="fv-editor-inputs">
        <Field label="Certificate name" value={credential.name} maxLength={120} onChange={(name) => update(credential.id, { name })} placeholder="e.g. JavaScript (Basic)" />
        <Field label="Issuer (optional)" value={credential.issuer ?? ''} maxLength={110} onChange={(issuer) => update(credential.id, { issuer })} placeholder="e.g. HackerRank" />
        <Field label="Issue date (optional)" value={credential.issued ?? ''} maxLength={80} onChange={(issued) => update(credential.id, { issued })} placeholder="e.g. June 2026" />
        <Field label="Credential link (optional)" value={credential.verificationUrl ?? ''} maxLength={400} type="url" onChange={(verificationUrl) => update(credential.id, { verificationUrl })} placeholder="https://www.hackerrank.com/certificates/…" hint="Leave blank if there is no public certificate page. Only HTTP and HTTPS links are accepted." />
      </div>
      {renderImage({ label: 'Certificate image', selection: credential.image, setSelection: (image) => update(credential.id, { image }) })}
    </EditorCard>)}
    <button type="button" className="fv-button fv-add" onClick={() => add()} disabled={full}>Add certification</button>
    <p className="fv-hint">{credentials.length}/12 certificate cards. Images use your existing portfolio image storage.</p>
    {legacy.length > 0 && <div className="fv-certificate-legacy">
      <h4>Existing text certifications</h4>
      <p className="fv-hint">These are still displayed. Add details to turn one into an editable card with an optional image and link.</p>
      {legacy.map((name) => <div className="fv-certificate-legacy-row" key={certificationNameKey(name)}><p>{name}</p>
        <button type="button" className="fv-button" aria-label={`Add details to ${name}`} onClick={() => add(name, true)} disabled={full}>Add details</button>
        <button type="button" className="fv-text-button" aria-label={`Remove ${name}`} onClick={() => updateDraft((current) => removeLegacy(current, name))}>Remove</button>
      </div>)}
    </div>}
  </div>;
}
