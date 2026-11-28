import type { PortfolioContent } from '../../shared/schema';
import { resumeDownloadUrl } from '../../shared/resume';
import { ExternalLink, safeExternal } from './Portfolio';
import { Icon } from './Icons';
import { credentialContent } from './immersive/presentation';
import '../../styles/resume.css';

export function Resume({ content, basePath, backHref = basePath, demo = false }: {
  content: PortfolioContent;
  basePath: string;
  backHref?: string;
  demo?: boolean;
}) {
  const { identity, projects, experiences, education, contact } = content;
  const { skills, certifications } = credentialContent(content);
  const visible = (key: string) => content.sections.some((section) => section.key === key && section.visible);
  const summary = identity.introduction || identity.positioning;
  const email = visible('contact') && contact.showEmail ? contact.email : '';
  const links = visible('contact') ? contact.links.filter(({ label, url }) => label && safeExternal(url)) : [];

  return <div className="pf-resume-shell">
    {demo && <div className="pf-case-demo"><div className="wrap">Sample portfolio · fictional content</div></div>}
    <header className="pf-resume-bar">
      <a className="pf-resume-back" href={backHref}><Icon name="left" /> Back to portfolio</a>
      <div className="pf-resume-actions">
        {content.resumePdf && <a className="pf-resume-download" href={resumeDownloadUrl(content.resumePdf.id)} download>Download uploaded PDF <Icon name="down" /></a>}
        <button className="pf-resume-print" type="button" data-print="" hidden>Print / Save as PDF</button>
      </div>
      <noscript>Use your browser’s print command to save as PDF.</noscript>
    </header>
    <main className="pf-resume" id="main-content" aria-label="Portfolio résumé">
      <header className="pf-resume-heading">
        <h1>{identity.name}</h1>
        <p className="pf-resume-role">{identity.role}</p>
        {(email || links.length > 0) && <div className="pf-resume-contact">
          {email && <a href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>{email}</a>}
          {links.map((link, i) => <ExternalLink key={i} url={link.url}>{link.label}</ExternalLink>)}
        </div>}
      </header>
      {summary && <section className="pf-resume-block"><h2>Professional Summary</h2><p>{summary}</p></section>}
      {visible('experience') && experiences.length > 0 && <section className="pf-resume-block"><h2>Experience</h2>
        {experiences.map((entry) => <article key={entry.id}>
          <header className="pf-resume-entry">
            <div><h3>{entry.role}</h3><p className="pf-resume-meta">{entry.organisation}</p></div>
            {entry.dates && <p className="pf-resume-dates">{entry.dates}</p>}
          </header>
          {entry.contributions.length > 0 && <ul>{entry.contributions.map((item, i) => <li key={i}>{item}</li>)}</ul>}
        </article>)}
      </section>}
      {visible('work') && projects.length > 0 && <section className="pf-resume-block"><h2>Projects</h2>
        {projects.map((project) => <article key={project.id}>
          <header className="pf-resume-entry">
            <div>
              <h3><a href={basePath + '/projects/' + encodeURIComponent(project.slug)}>{project.title}</a></h3>
              {project.role && <p className="pf-resume-meta">{project.role}</p>}
            </div>
            {project.dates && <p className="pf-resume-dates">{project.dates}</p>}
          </header>
          {project.summary && <p>{project.summary}</p>}
          {project.technologies.length > 0 && <p className="pf-resume-stack">{project.technologies.join(' · ')}</p>}
        </article>)}
      </section>}
      {visible('about') && skills.length > 0 && <section className="pf-resume-block"><h2>Skills</h2>
        <dl className="pf-resume-skills">{skills.map((group) => <div key={group.id}>
          <dt>{group.label}</dt><dd>{group.skills.join(' · ')}</dd>
        </div>)}</dl>
      </section>}
      {visible('about') && education.length > 0 && <section className="pf-resume-block"><h2>Education</h2>
        {education.map((entry) => <article key={entry.id}>
          <header className="pf-resume-entry">
            <div><h3>{entry.qualification}</h3><p className="pf-resume-meta">{entry.organisation}</p></div>
            {entry.dates && <p className="pf-resume-dates">{entry.dates}</p>}
          </header>
          {entry.description && <p>{entry.description}</p>}
        </article>)}
      </section>}
      {visible('about') && certifications.length > 0 && <section className="pf-resume-block"><h2>Certifications</h2>
        <ul>{certifications.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>}
    </main>
  </div>;
}
