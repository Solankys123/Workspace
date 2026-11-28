import type { PortfolioContent } from '../../shared/schema';

export function ExperienceHeading({ record }: { record: PortfolioContent['experiences'][number] }) {
  return <header className="pf-experience-heading">
    <div>
      <h3>{record.role}</h3>
      <p className="pf-experience-organisation">{record.organisation}</p>
    </div>
    {record.dates && <p className="pf-experience-date">{record.dates}</p>}
  </header>;
}
