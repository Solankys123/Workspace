import type { ReactNode } from 'react';
import { defaultPresentation, type PortfolioContent } from '../../../shared/schema';
import type { SignatureTheme } from '../../../shared/signature';
import { presentationStyle } from '../../../shared/presentation-style';
import { mediaUrl } from '../../../shared/media';
import { portfolioCredentials } from '../../../shared/certifications';
import { ProjectImage } from '../Portfolio';
import { ExperienceHeading } from '../ExperienceHeading';
import { Certifications } from '../Certifications';
import { ProjectLinks, SocialLinks, publicSocialLinks } from '../Links';
import { ResumeSection } from '../ResumeSection';
import { credentialContent, projectHref } from '../immersive/presentation';
import '../../../styles/signature.css';

type Project = PortfolioContent['projects'][number];
type Identity = PortfolioContent['identity'];
type Section = PortfolioContent['sections'][number]['key'];
const labels: Record<Section, string> = { work: 'Projects', experience: 'Experience', about: 'About', contact: 'Contact' };
const titles: Record<Section, string> = { work: 'Selected work', experience: 'Experience', about: 'A little more about me', contact: 'Let’s start a conversation.' };
const themeNames: Record<SignatureTheme, string> = {
  noir: 'Night Console', swiss: 'Swiss Archive', atelier: 'Plain Executive', index: 'Floating Index', monochrome: 'Monochrome',
  terminal: 'Purple Stack', blur: 'Soft Focus', frame: 'Creative Frame', gallery: 'Gallery', minimal: 'Minimum One',
};

function Monogram({ name }: { name: string }) {
  return <span className="sig-monogram" aria-hidden="true">{name.trim().split(/\s+/u).slice(0, 2).map(part => [...part][0]).join('').toUpperCase()}</span>;
}

function Tags({ values, label }: { values: string[]; label: string }) {
  return values.length ? <ul className="sig-tags" aria-label={label}>{values.map((value, index) => <li key={index}>{value}</li>)}</ul> : null;
}

function Portrait({ identity, className = '' }: { identity: Identity; className?: string }) {
  return identity.avatar ? <figure className={'sig-portrait ' + className}>
    <img src={mediaUrl(identity.avatar.assetId)} alt={identity.avatar.alt} width={720} height={900} decoding="async" fetchPriority="high" />
  </figure> : null;
}

function OrbitArtwork() {
  return <div className="sig-orbit-art" aria-hidden="true"><span/><span/><span/><span/><span/><span/><i/><i/><i/></div>;
}

function ProjectVisual({ project, eager = false }: { project?: Project; eager?: boolean }) {
  return project?.images[0] ? <ProjectImage media={project.images[0]} eager={eager} compact /> : <OrbitArtwork />;
}

function ProjectShowcase({ projects, fallback, framed = false }: { projects: Project[]; fallback: string; framed?: boolean }) {
  const selected = projects.slice(0, 5);
  return <div data-sig-showcase className={framed ? 'sig-showcase sig-showcase-framed' : 'sig-showcase'}>
    {selected.length ? selected.map((project, index) => <div key={project.id} data-sig-slide hidden={index !== 0}>
      <div className={framed ? 'sig-frame-slide' : 'sig-console-display'}><ProjectVisual project={project} eager={index === 0}/></div>
      <div className={framed ? 'sig-frame-caption' : 'sig-console-caption'}><span>{project.title}</span>{!framed && <span className="sig-console-cross" aria-hidden="true">+</span>}</div>
    </div>) : <><div className={framed ? 'sig-frame-slide' : 'sig-console-display'}><OrbitArtwork/></div><p className={framed ? 'sig-frame-caption' : 'sig-console-caption'}>{fallback}</p></>}
    {selected.length > 1 && <div className="sig-showcase-controls" data-sig-showcase-controls hidden role="group" aria-label="Hero project preview">{selected.map((project,index) => <button type="button" key={project.id} data-sig-slide-choice={index} aria-pressed={index === 0} aria-label={'Preview ' + project.title}><span aria-hidden="true"/></button>)}<span data-sig-slide-status aria-live="polite" className="a11y-only"/></div>}
  </div>;
}

function HeroActions({ work }: { work: boolean }) {
  return <div className="sig-hero-actions">
    {work && <a className="sig-button sig-button-primary" href="#signature-work">Explore my work</a>}
    <a className="sig-button sig-button-secondary" href="#resume">View résumé</a>
  </div>;
}

function HeroCopy({ content, work, eyebrow = 'Independent perspective. Considered work.', children, compact = false }: {
  content: PortfolioContent; work: boolean; eyebrow?: string; children?: ReactNode; compact?: boolean;
}) {
  const { identity } = content;
  return <div className="sig-hero-copy">
    <p className="sig-eyebrow sig-hero-eyebrow">{eyebrow}</p>
    <h1 className="sig-name">{identity.name}</h1>
    <p className="sig-role">{identity.role}</p>
    {identity.positioning && <p className="sig-positioning">{identity.positioning}</p>}
    {!compact && identity.introduction && <p className="sig-introduction">{identity.introduction}</p>}
    {children}
    <HeroActions work={work}/>
  </div>;
}

function Hero({ content, view, projects, work, skills }: {
  content: PortfolioContent; view: SignatureTheme; projects: Project[]; work: boolean; skills: string[];
}) {
  const { identity } = content;
  const availability = content.availability ? <p className="sig-availability">{content.availability}</p> : null;
  const project = projects[0];
  switch (view) {
    case 'noir': return <>
      <div className="sig-noir-grid" aria-hidden="true"/>
      <HeroCopy content={content} work={work} eyebrow="Thoughtful work. Lasting impact.">{availability}</HeroCopy>
      <div className="sig-console-scene">
        <div className="sig-night-window" aria-hidden="true"><i/><span/><span/><span/><span/><span/></div>
        <div className="sig-desk-lamp" aria-hidden="true"><span/><i/></div>
        <div className="sig-console-glow" aria-hidden="true"/>
        <div className="sig-console-window" data-sig-tilt>
          <div className="sig-console-bar"><span className="sig-window-lights" aria-hidden="true"><i/><i/><i/></span><span>{project ? 'Selected project' : 'Creative workspace'}</span></div>
          <ProjectShowcase projects={projects} fallback={identity.role}/>
        </div>
        <div className="sig-console-plinth" aria-hidden="true"/>
        <p className="sig-scene-caption">{project ? 'A glimpse of what I make.' : 'Ideas, shaped with intention.'}</p>
      </div>
    </>;
    case 'swiss': return <>
      <div className="sig-swiss-meta"><p>{identity.role}</p>{availability}<span className="sig-swiss-mark" aria-hidden="true">✳</span></div>
      <div className="sig-swiss-title"><h1 className="sig-name">{identity.name}</h1><p className="sig-swiss-outline" aria-hidden="true">Portfolio</p></div>
      <div className="sig-swiss-bottom"><div>{identity.positioning && <p className="sig-positioning">{identity.positioning}</p>}{identity.introduction && <p className="sig-introduction">{identity.introduction}</p>}</div><HeroActions work={work}/></div>
    </>;
    case 'atelier': return <>
      <div className="sig-atelier-heading"><Portrait identity={identity}/>{availability}</div>
      <HeroCopy content={content} work={work} eyebrow="A personal collection of work."/>
      <div className="sig-atelier-rule" aria-hidden="true"><span/><span/><span/></div>
    </>;
    case 'index': return <>
      <div className="sig-index-heading"><p className="sig-eyebrow">Work, experience & ideas</p>{availability}</div>
      <h1 className="sig-name">{identity.name}</h1>
      <div className="sig-index-description"><p className="sig-role">{identity.role}</p><div>{identity.positioning && <p className="sig-positioning">{identity.positioning}</p>}{identity.introduction && <p className="sig-introduction">{identity.introduction}</p>}<HeroActions work={work}/></div></div>
      {projects.some(item => item.images.length) && <div className="sig-index-contact-sheet" aria-label="A preview of selected work">{projects.filter(item => item.images.length).slice(0, 3).map(item => <figure key={item.id}><ProjectVisual project={item}/><figcaption>{item.title}</figcaption></figure>)}</div>}
    </>;
    case 'monochrome': return <>
      <div className="sig-escape-side"><p className="sig-eyebrow">A considered perspective</p><div className="sig-escape-photo">{identity.avatar ? <Portrait identity={identity}/> : <div className="sig-escape-sculpture" aria-hidden="true"><span/><span/><span/><span/><span/></div>}</div>{availability}</div>
      <HeroCopy content={content} work={work} eyebrow="Made with purpose."/>
    </>;
    case 'terminal': return <>
      <div className="sig-stack-backdrop" aria-hidden="true"/>
      <HeroCopy content={content} work={work} eyebrow="Explore the thinking behind the work.">{availability}</HeroCopy>
      <div className="sig-terminal-window" data-sig-tilt><div className="sig-console-bar"><span className="sig-window-lights" aria-hidden="true"><i/><i/><i/></span><span>profile / overview</span></div>
        <div className="sig-terminal-content"><p className="sig-terminal-command"><span aria-hidden="true">$</span> about {identity.name}</p><p className="sig-terminal-role">{identity.role}</p>{skills.length > 0 && <div className="sig-terminal-skills"><p className="sig-eyebrow">Tools & capabilities</p><Tags values={skills.slice(0, 8)} label="Selected capabilities"/></div>}{project && <div className="sig-terminal-project"><p className="sig-eyebrow">From my projects</p><h2>{project.title}</h2><ProjectVisual project={project}/></div>}</div>
      </div>
    </>;
    case 'blur': return <>
      <div className="sig-haze" aria-hidden="true"><i/><i/><i/></div>
      <div className="sig-blur-identity">{identity.avatar ? <Portrait identity={identity}/> : <Monogram name={identity.name}/>}</div>
      <HeroCopy content={content} work={work} eyebrow="A clear point of view.">{availability}</HeroCopy>
    </>;
    case 'frame': return <>
      <div className="sig-frame-topline"><p className="sig-eyebrow">Open to possibility</p><span className="sig-frame-symbol" aria-hidden="true">✳</span></div>
      <HeroCopy content={content} work={work} eyebrow="A portfolio of ideas in action.">{availability}</HeroCopy>
      <div className="sig-frame-art"><div className="sig-frame-art-border" aria-hidden="true"/>{identity.avatar ? <><Portrait identity={identity}/><span className="sig-frame-caption">{identity.name}</span></> : <ProjectShowcase projects={projects} fallback={identity.role} framed/>}</div>
    </>;
    case 'gallery': return <>
      <div className="sig-gallery-intro"><HeroCopy content={content} work={work} eyebrow="Selected work / Personal portfolio" compact/>{availability}</div>
      <div className="sig-gallery-hero-image"><ProjectVisual project={project} eager/><div className="sig-gallery-hero-caption"><span>{project?.title ?? identity.role}</span>{project?.dates && <span>{project.dates}</span>}</div></div>
      {identity.introduction && <p className="sig-gallery-description">{identity.introduction}</p>}
    </>;
    case 'minimal': return <>
      <div className="sig-minimal-identity">{identity.avatar ? <Portrait identity={identity}/> : <Monogram name={identity.name}/>}<div><p className="sig-eyebrow">Personal portfolio</p>{availability}</div></div>
      <HeroCopy content={content} work={work} eyebrow="Hello, I’m"/>
    </>;
  }
}

function WorkCard({ project, index, href, detailLinks, theme }: { project: Project; index: number; href: string; detailLinks: boolean; theme: SignatureTheme }) {
  const visual = <><ProjectVisual project={project}/>{!project.images.length && <span className="sig-project-placeholder-label">{project.title}</span>}</>;
  return <article className="sig-project" data-project={project.slug} data-sig-project-tags={JSON.stringify(project.technologies.map(value => value.toLocaleLowerCase()))} data-sig-reveal data-featured={project.featured || undefined}>
    {detailLinks
      ? <a className="sig-project-image" href={href} aria-label={'Read case study: ' + project.title} data-sig-preview>{visual}</a>
      : <div className="sig-project-image">{visual}</div>}
    <div className="sig-project-copy">
      <div className="sig-project-meta">{(theme === 'swiss' || theme === 'index') && <span className="sig-project-position">{String(index + 1).padStart(2, '0')}</span>}{project.featured && <span className="sig-featured">Featured</span>}{project.dates && <span>{project.dates}</span>}</div>
      <h3>{detailLinks ? <a href={href}>{project.title}</a> : project.title}</h3>
      {project.role && <p className="sig-project-role">{project.role}</p>}
      {project.summary && <p className="sig-project-summary">{project.summary}</p>}
      <Tags values={project.technologies} label="Project technologies"/>
      {detailLinks && <div className="sig-project-actions"><a href={href} className="sig-text-link">Read case study</a><ProjectLinks project={project}/></div>}
    </div>
  </article>;
}

export function SignaturePortfolio({ content, basePath, view, preview = false, detailLinks = true, demo = false }: {
  content: PortfolioContent; basePath: string; view: SignatureTheme; preview?: boolean; detailLinks?: boolean; demo?: boolean;
}) {
  const settings = content.presentation ?? defaultPresentation;
  const isVisible = (key: Section) => content.sections.some(section => section.key === key && section.visible);
  const { skills } = credentialContent(content);
  const credentials = portfolioCredentials(content);
  const projects = isVisible('work') ? content.projects : [];
  const filterTags = [...new Map(projects.flatMap(project => project.technologies).map(value => [value.toLocaleLowerCase(),value])).entries()].slice(0, 7);
  const links = publicSocialLinks(content);
  const email = isVisible('contact') && content.contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(content.contact.email) ? content.contact.email : '';
  const populated: Record<Section, boolean> = {
    work: !!projects.length, experience: !!content.experiences.length,
    about: !!(content.about || skills.length || content.education.length || credentials.length), contact: !!(email || links.length),
  };
  const sections = content.sections.filter(section => section.visible && populated[section.key]);
  const Main = preview && !detailLinks ? 'div' : 'main';
  const style = presentationStyle(settings, 'signature');
  return <div className="sig-theme" data-signature-theme={view} data-signature-motion={settings.motion} data-signature-embedded={preview && !detailLinks || undefined} data-signature-font={settings.custom?.font ?? 'default'} data-signature-density={settings.custom?.density ?? 'comfortable'} style={style}>
    <header className="sig-header">
      <a className="sig-brand" href="#signature-home"><span className="sig-brand-mark" aria-hidden="true"/><span>{content.identity.name}</span></a>
      <nav className="sig-nav" aria-label="Portfolio sections">{sections.map(section => <a key={section.key} href={'#signature-' + section.key}>{labels[section.key]}</a>)}<a href="#resume">Résumé</a></nav>
      {detailLinks && <a className="sig-recruiter" href={demo ? `/demo/themes/${view}/recruiter` : basePath + '?view=recruiter'}>Recruiter view</a>}
    </header>
    <Main className="sig-main" id={preview && !detailLinks ? undefined : 'main-content'}>
      <section id="signature-home" className="sig-hero" data-portrait={Boolean(content.identity.avatar)}><Hero content={content} view={view} projects={projects} work={projects.length > 0} skills={isVisible('about') ? skills.flatMap(group => group.skills) : []}/></section>
      {links.length > 0 && <div className="sig-hero-social"><SocialLinks links={links} interactive={detailLinks}/></div>}
      {sections.map(({ key }) => <section className={'sig-section sig-section-' + key} id={'signature-' + key} key={key}>
        <header className="sig-section-heading" data-sig-reveal><p className="sig-eyebrow">{labels[key]}</p><h2>{titles[key]}</h2>{key === 'work' && <p className="sig-section-description">A closer look at the work, the thinking, and the outcomes.</p>}</header>
        {key === 'work' && <div data-sig-work>
          {(view === 'index' || view === 'swiss') && filterTags.length > 0 && projects.length > 1 && <div className="sig-work-filter" data-sig-work-filter hidden>
            <div role="group" aria-label="Filter projects by technology"><button type="button" data-sig-filter="" aria-pressed="true">All projects</button>{filterTags.map(([key,label]) => <button type="button" key={key} data-sig-filter={key} aria-pressed="false">{label}</button>)}</div>
            <p className="sig-filter-status" data-sig-filter-status aria-live="polite">{projects.length} projects</p>
          </div>}
          <div className="sig-projects">{projects.map((project, index) => <WorkCard key={project.id} project={project} index={index} href={projectHref(basePath, project.slug, view, demo)} detailLinks={detailLinks} theme={view}/>)}</div>
        </div>}
        {key === 'experience' && <div className="sig-experiences">{content.experiences.map(experience => <article className="sig-experience" data-sig-reveal key={experience.id}><ExperienceHeading record={experience}/>{experience.contributions.length > 0 && <ul>{experience.contributions.map((contribution, index) => <li key={index}>{contribution}</li>)}</ul>}</article>)}</div>}
        {key === 'about' && <div className="sig-about-content">
          {content.about && <p className="sig-about-prose" data-sig-reveal>{content.about}</p>}
          {skills.length > 0 && <div className="sig-capabilities">{skills.map(group => <article key={group.id} data-sig-reveal><h3>{group.label}</h3><Tags values={group.skills} label={group.label}/></article>)}</div>}
          {content.education.length > 0 && <div className="sig-education"><h3>Education</h3>{content.education.map(education => <article key={education.id} data-sig-reveal><h4>{education.qualification}</h4><p>{[education.organisation, education.dates].filter(Boolean).join(' · ')}</p>{education.description && <p>{education.description}</p>}</article>)}</div>}
          {credentials.length > 0 && <div className="sig-credentials"><h3>Certifications</h3><Certifications credentials={credentials} interactive={detailLinks}/></div>}
        </div>}
        {key === 'contact' && <div className="sig-contact" data-sig-reveal>{email && (detailLinks ? <a className="sig-email" href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>{email}</a> : <p className="sig-email">{email}</p>)}<SocialLinks links={links} interactive={detailLinks}/></div>}
      </section>)}
      <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks}/>
    </Main>
    <footer className="sig-footer"><a href="#signature-home">Back to top</a><span>{content.identity.name} · {themeNames[view]}</span><button type="button" data-motion-toggle hidden>Reduce motion</button>{detailLinks && <a href="/">Made with FolioVerse</a>}</footer>
  </div>;
}
