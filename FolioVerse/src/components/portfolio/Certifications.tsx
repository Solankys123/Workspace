import type { Credential } from '../../shared/certifications';
import { mediaUrl } from '../../shared/media';
import { safeExternal } from './Links';
import '../../styles/certifications.css';

function CredentialLink({ url }: { url: string }) {
  const href = safeExternal(url);
  return href ? <a className="fv-credential-link" href={href} target="_blank" rel="noopener noreferrer">View credential</a> : null;
}

export function Certifications({ credentials, interactive = true, compact = false }: {
  credentials: Credential[];
  interactive?: boolean;
  compact?: boolean;
}) {
  if (!credentials.length) return null;
  return <ul className={'fv-credentials' + (compact ? ' fv-credentials-compact' : '')} aria-label="Certifications">
    {credentials.map((credential, index) => <li className="fv-credential" key={`${credential.id}-${index}`}>
      <article className="fv-credential-card" aria-label={credential.name}>
        {!compact && credential.image && <div className="fv-credential-media">
          {interactive ? <a href={mediaUrl(credential.image.assetId)} target="_blank" rel="noopener noreferrer" data-certificate-open aria-label={`View ${credential.name} certificate image`}>
            <img src={mediaUrl(credential.image.assetId)} alt={credential.image.alt} width={640} height={452} loading="lazy" decoding="async" />
            <span className="fv-credential-image-action">View certificate</span>
          </a> : <img src={mediaUrl(credential.image.assetId)} alt={credential.image.alt} width={640} height={452} loading="lazy" decoding="async" />}
        </div>}
        <div className="fv-credential-copy">
          <p className="fv-credential-name"><strong>{credential.name}</strong></p>
          {(credential.issuer || credential.issued) && <p className="fv-credential-meta">{[credential.issuer, credential.issued].filter(Boolean).join(' · ')}</p>}
          {credential.verificationUrl && interactive && <CredentialLink url={credential.verificationUrl} />}
        </div>
        {!compact && interactive && credential.image && <dialog className="fv-certificate-dialog" aria-label={`${credential.name} certificate image`}>
          <header className="fv-certificate-toolbar"><p>{credential.name}</p><button type="button" data-certificate-zoom aria-pressed="false">Zoom</button><button type="button" data-certificate-close>Close</button></header>
          <div className="fv-certificate-canvas"><img data-certificate-full alt={credential.image.alt} /></div>
          <p className="fv-certificate-caption">{[credential.issuer, credential.issued].filter(Boolean).join(' · ') || 'Certificate image provided by the portfolio owner.'}</p>
        </dialog>}
      </article>
    </li>)}
  </ul>;
}
