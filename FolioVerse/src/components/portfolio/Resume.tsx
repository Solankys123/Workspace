import type { PortfolioContent } from '../../shared/schema';
import { ExternalLink } from './Portfolio';
import { DetailFooter } from './CaseStudy';
import { Icon } from './Icons';
import { credentialContent } from './immersive/presentation';
import { resumeDownloadUrl } from '../../shared/resume';

export function Resume({ content, basePath, demo = false }: { content: PortfolioContent; basePath: string; demo?: boolean }) {
  const { identity, projects, experiences, education, contact } = content;
  const { skills: capabilities, certifications } = credentialContent(content);
  const visible = (key: string) => content.sections.some((section) => section.key === key && section.visible);
  return (
    <>
      {demo && <div className="pf-case-demo"><div className="wrap">Sample portfolio · fictional content</div></div>}
      <header className="wrap pf-case-bar pf-resume-bar">
        <a className="fv-text-link" href={basePath}><Icon name="left" /> Back to portfolio</a>
        {content.resumePdf && <a className="fv-text-link" href={resumeDownloadUrl(content.resumePdf.id)} download>Download uploaded PDF <Icon name="down" /></a>}
        <button className="fv-button fv-button-dark" type="button" data-print="" hidden>Print / Save as PDF</button>
        <noscript>Use your browser’s print command to save as PDF.</noscript>
      </header>
      <main className="pf-resume" id="main-content">
        <header>
          <h1>{identity.name}</h1>
          <p className="pf-resume-role">{identity.role}</p>
          {(identity.introduction || identity.positioning) && <p>{identity.introduction || identity.positioning}</p>}
          {visible('contact') && (contact.showEmail && contact.email || contact.links.length > 0) && <div className="pf-resume-contact">
            {contact.showEmail && contact.email && <a href={'mailto:' + encodeURIComponent(contact.email).replace('%40', '@')}>{contact.email}</a>}
            {contact.links.map((link, i) => <ExternalLink key={i} url={link.url}>{link.label}</ExternalLink>)}
          </div>}
        </header>
        {visible('experience') && experiences.length > 0 && <section><h2>Experience</h2>{experiences.map((entry) => <article key={entry.id}>
          <h3>{entry.role}{entry.role && entry.organisation && ' · '}{entry.organisation}</h3>
          {entry.dates && <p className="pf-resume-dates">{entry.dates}</p>}
          {entry.contributions.length > 0 && <ul>{entry.contributions.map((item, i) => <li key={i}>{item}</li>)}</ul>}
        </article>)}</section>}
        {visible('work') && projects.length > 0 && <section><h2>Selected work</h2>{projects.map((project) => <article key={project.id}>
          <h3><a href={basePath + '/projects/' + encodeURIComponent(project.slug)}>{project.title}</a></h3>
          {project.role && <p className="pf-resume-dates">{project.role}</p>}
          {project.summary && <p>{project.summary}</p>}
        </article>)}</section>}
        {visible('about') && capabilities.length > 0 && <section><h2>Capabilities</h2>{capabilities.map((group) => <article key={group.id}>
          <h3>{group.label}</h3><p>{group.skills.join(' · ')}</p>
        </article>)}</section>}
        {visible('about') && education.length > 0 && <section><h2>Education</h2>{education.map((entry) => <article key={entry.id}>
          <h3>{entry.qualification || entry.organisation}</h3>
          <p className="pf-resume-dates">{[entry.qualification && entry.organisation, entry.dates].filter(Boolean).join(' · ')}</p>
          {entry.description && <p>{entry.description}</p>}
        </article>)}</section>}
        {visible('about') && certifications.length > 0 && <section><h2>Certifications</h2><ul>{certifications.map((item) => <li key={item}>{item}</li>)}</ul></section>}
      </main>
      <DetailFooter />
    </>
  );
}
