import type { PortfolioContent } from '../../shared/schema';
import { resumeDownloadUrl } from '../../shared/resume';
import { Icon } from './Icons';

export function portfolioNavigation(home: string, sectionHref: (key: 'about' | 'work' | 'experience' | 'contact') => string, visible: (key: 'about' | 'work' | 'experience' | 'contact') => boolean) {
  return [
    { label: 'Home', href: home },
    ...(visible('about') ? [{ label: 'About', href: sectionHref('about') }] : []),
    { label: 'Resume', href: '#resume' },
    ...(visible('work') ? [{ label: 'Projects', href: sectionHref('work') }] : []),
    ...(visible('experience') ? [{ label: 'Experience', href: sectionHref('experience') }] : []),
    ...(visible('contact') ? [{ label: 'Contact', href: sectionHref('contact') }] : []),
  ];
}

export function ResumeSection({ basePath, file, detailLinks, resumeQuery = '' }: {
  basePath: string;
  file?: PortfolioContent['resumePdf'];
  detailLinks: boolean;
  resumeQuery?: string;
}) {
  return <section className="fv-resume-section" id="resume" aria-labelledby="fv-resume-heading">
    <div className="fv-resume-inner">
      <h2 id="fv-resume-heading">Resume</h2>
      <div className="fv-resume-options">
        <article>
          <h3>Portfolio resume</h3>
          <p>View a printable résumé generated from this portfolio.</p>
          {detailLinks && <a href={basePath + '/resume' + resumeQuery}>View portfolio resume <Icon name="arrow" /></a>}
        </article>
        <article>
          <h3>Uploaded resume</h3>
          {file
            ? <a href={resumeDownloadUrl(file.id)} download>Download uploaded PDF <Icon name="down" /></a>
            : <p>No PDF available.</p>}
        </article>
      </div>
    </div>
  </section>;
}
