import type { PortfolioContent } from '../../shared/schema';
import { mediaUrl } from '../../shared/media';

export function ExperienceHeading({ record }: { record: PortfolioContent['experiences'][number] }) {
  return <header className="pf-experience-heading">
    <div className="pf-experience-identity">
      {record.logoAssetId && <img className="pf-experience-logo" src={mediaUrl(record.logoAssetId)} alt=""
        width={48} height={48} loading="lazy" decoding="async" />}
      <div>
        <h3>{record.role}</h3>
        <p className="pf-experience-organisation">{record.organisation}</p>
      </div>
    </div>
    {record.dates && <p className="pf-experience-date">{record.dates}</p>}
  </header>;
}
