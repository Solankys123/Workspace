import type { ReactNode } from 'react';
import type { PortfolioContent } from '../../shared/schema';
import { mediaUrl } from '../../shared/media';
import { Icon } from './Icons';
import { ExternalLink, ProjectLinks, publicSocialLinks, safeExternal, SocialLinks } from './Links';
import { ExperienceHeading } from './ExperienceHeading';
import { portfolioNavigation, ResumeSection } from './ResumeSection';
import { credentialContent } from './immersive/presentation';
import { Certifications } from './Certifications';
import '../../styles/classic.css';

type Project = PortfolioContent['projects'][number];
type Media = Project['images'][number];
type Section = PortfolioContent['sections'][number]['key'];

const label: Record<Section, string> = { work: 'Work', experience: 'Experience', about: 'About', contact: 'Contact' };

export function ProjectImage({ media, eager = false, compact = false }: { media: Media; eager?: boolean; compact?: boolean }) {
  const signal = media.assetId === '/demo/signal.webp';

  return (
    <img
      src={mediaUrl(media.assetId)} alt={media.alt}
      srcSet={signal ? '/demo/signal-small.webp 768w, /demo/signal.webp 1440w' : undefined}
      sizes={signal ? (compact ? '(max-width: 700px) 90vw, 44vw' : '(max-width: 800px) 92vw, 90vw') : undefined}
      width={1440} height={810}
      loading={eager ? 'eager' : 'lazy'} decoding="async"
      fetchPriority={eager ? 'high' : undefined}
    />
  );
}

function initials(name: string) {
  return name.trim().split(/\s+/u).filter(Boolean).slice(0, 2).map((part) => [...part][0]).join('').toLocaleUpperCase() || 'FV';
}

function WorkCard({ project, basePath, detailLinks, featured }: { project: Project; basePath: string; detailLinks: boolean; featured?: boolean }) {
  const hasLinks = detailLinks && (safeExternal(project.liveUrl) || safeExternal(project.sourceUrl));
  return (
    <article className={'pf-work-card' + (featured ? ' pf-work-card-large' : '')}>
      {!detailLinks ?
        <div className="pf-project-link">
          <WorkCardContents project={project} featured={featured} />
        </div> :
        <a href={basePath + '/projects/' + encodeURIComponent(project.slug)} className="pf-project-link" aria-label={'Read the ' + project.title + ' case study'}>
          <WorkCardContents project={project} featured={featured} linked />
        </a>
      }
      {(project.technologies.length > 0 || hasLinks) && (
        <div className="pf-project-extra">
          {project.technologies.length > 0 && <ul className="pf-tags" aria-label="Technologies">{project.technologies.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          {hasLinks && <ProjectLinks project={project} />}
        </div>
      )}
    </article>
  );
}

function WorkCardContents({ project, featured, linked }: { project: Project; featured?: boolean; linked?: boolean }) {
  return (
    <>
      <div className="pf-project-frame">
        {project.images[0] ? <ProjectImage media={project.images[0]} compact={!featured} /> :
          <div className="pf-project-fallback" aria-hidden="true">
            <Icon name="star" />
          </div>}
      </div>
      <div className="pf-project-info">
        {(project.role || project.dates) && <p className="fv-eyebrow">{[project.role, project.dates].filter(Boolean).join(' · ')}</p>}
        <h3>{project.title || 'Untitled project'}</h3>
        {project.summary && <p>{project.summary}</p>}
        {linked && <span className="pf-project-cue" aria-hidden="true">Read case study <Icon name="arrow" /></span>}
      </div>
    </>
  );
}

function ArchiveProject({ project, basePath, detailLinks }: { project: Project; basePath: string; detailLinks: boolean }) {
  const contents = <>
    {project.images[0] && <div className="pf-archive-image"><ProjectImage media={project.images[0]} compact /></div>}
    <div className="pf-archive-copy">
      <h4>{project.title}</h4>
      {project.summary && <p>{project.summary}</p>}
    </div>
    {detailLinks && <Icon name="arrow" />}
  </>;
  return <li>
    {detailLinks
      ? <a href={basePath + '/projects/' + encodeURIComponent(project.slug)} aria-label={'Read the ' + project.title + ' case study'}>{contents}</a>
      : <div className="pf-archive-preview">{contents}</div>}
    {detailLinks && <ProjectLinks project={project} className="pf-archive-outbound" />}
  </li>;
}

function About({ content, id, preview, detailLinks }: { content: PortfolioContent; id: string; preview: boolean; detailLinks: boolean }) {
  const { skills, certifications, credentials } = credentialContent(content);
  const { about, education } = content;
  const skillGroups = skills.filter((group) => group.skills.length > 0);
  return (
    <section className="pf-about" id={id} data-chapter={preview ? undefined : ''}>
      <div className="pf-wrap pf-section-wrap">
        <div className="pf-about-intro">
          <h2 className="pf-section-title">About</h2>
          {about && <p className="pf-about-lede">{about}</p>}
        </div>
        <div className="pf-about-details" data-entrance="">
          {skillGroups.length > 0 && <section className="pf-about-panel">
            <h3>Skills</h3>
            <div className="pf-capabilities">
              {skillGroups.map((group) => <div key={group.id} className="pf-skill-group">
                <h4>{group.label}</h4>
                <ul className="pf-tags">{group.skills.map((skill, index) => <li key={index}>{skill}</li>)}</ul>
              </div>)}
            </div>
          </section>}
          {(education.length > 0 || certifications.length > 0) && <div className="pf-about-panel pf-credentials">
            {education.length > 0 && <section>
              <h3>Education</h3>
              {education.map((record) => <article key={record.id}>
                <h4>{record.qualification}</h4>
                <p>{record.organisation}</p>
                {record.dates && <p className="pf-credential-date">{record.dates}</p>}
                {record.description && <p>{record.description}</p>}
              </article>)}
            </section>}
            {certifications.length > 0 && <section>
              <h3>Certifications</h3>
              <Certifications credentials={credentials} interactive={detailLinks} />
            </section>}
          </div>}
        </div>
      </div>
    </section>
  );
}

export default function Portfolio({
  content, basePath, demo = false, preview = false, standalone = false, detailLinks = !preview, viewPicker,
}: {
  content: PortfolioContent;
  basePath: string;
  demo?: boolean;
  preview?: boolean;
  standalone?: boolean;
  detailLinks?: boolean;
  viewPicker?: ReactNode;
}) {
  const { identity, contact, projects, experiences, capabilities, education } = content;
  const { certifications } = credentialContent(content);
  const name = identity.name || 'Your name';
  const email = contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(contact.email) ? contact.email : '';
  const links = publicSocialLinks(content);
  const hasContent: Record<Section, boolean> = {
    work: projects.length > 0,
    experience: experiences.length > 0,
    about: !!content.about || capabilities.some((group) => group.skills.length > 0) || education.length > 0 || certifications.length > 0,
    contact: !!email || links.length > 0,
  };
  const sections = content.sections.filter((section) => section.visible && hasContent[section.key]);
  const visible = (key: Section) => sections.some((section) => section.key === key);
  const anchor = (key: string) => preview ? 'preview-' + key : key;
  // Preserve Studio order, grouping only adjacent cards of the same visual style.
  const projectGroups: { cards: boolean; projects: Project[] }[] = [];
  projects.forEach((project, index) => {
    const cards = index === 0 || project.featured;
    const last = projectGroups[projectGroups.length - 1];
    if (last?.cards === cards) last.projects.push(project);
    else projectGroups.push({ cards, projects: [project] });
  });
  const heroProject = visible('work') ? projects.find((project) => project.images.length > 0) : undefined;
  const portrait = identity.avatar;
  const heroMedia = portrait || heroProject?.images[0];
  const topSection = visible('work') ? 'work' : sections[0]?.key;
  const mainId = preview && !standalone ? anchor('main-content') : 'main-content';
  const navigation = portfolioNavigation('#' + mainId, (key) => '#' + anchor(key), visible);
  const Main = preview && !standalone ? 'div' : 'main';

  return (
    <div className="pf-site">
      {demo && <div className="pf-demo-band"><div className="pf-wrap"><span>Sample portfolio · fictional content</span><a href="/"><span className="pf-band-made">Made with </span>FolioVerse <Icon name="arrow" /></a></div></div>}
      <header className="pf-header">
        <div className="pf-wrap pf-header-inner">
          <a className="pf-identity" href={'#' + mainId}>
            <span className="pf-initials" aria-hidden="true">{initials(name)}</span><span>{name}</span>
          </a>
          <nav className="pf-main-nav" aria-label="Portfolio" data-section-nav={preview ? undefined : ''}>
            {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <details className="public-menu pf-mobile-menu">
            <summary aria-label="Portfolio menu"><Icon name="menu" className="menu-open-icon" /><Icon name="close" className="menu-close-icon" /></summary>
            <nav aria-label="Mobile portfolio">
              {navigation.map(({ label, href }) => <a key={href} href={href}>{label} <Icon name="arrow" /></a>)}
            </nav>
          </details>
          {viewPicker}
        </div>
      </header>

      <Main id={mainId}>
        <section className="pf-introduction" aria-label="Introduction">
          <div className="pf-wrap pf-hero">
            <div className="pf-hero-copy">
              <p className="fv-eyebrow pf-hero-owner"><span></span>{name}</p>
              <h1>{identity.positioning || name}</h1>
              {identity.role && <p className="pf-role">{identity.role}</p>}
              <SocialLinks links={links} interactive={detailLinks} />
              {identity.introduction && <p className="pf-intro">{identity.introduction}</p>}
              <div className="pf-hero-actions">
                {topSection && <a className="fv-button fv-button-dark" href={'#' + anchor(topSection)}>{topSection === 'work' ? 'View selected work' : label[topSection]} <Icon name="down" /></a>}
                <a className="fv-text-link" href="#resume">Résumé <Icon name="arrow" /></a>
              </div>
              {content.availability && <p className="pf-available"><span aria-hidden="true"></span>{content.availability}</p>}
            </div>
            <div className="pf-hero-media">
              <figure className={portrait ? 'pf-portrait' : undefined}>
                <div className={'pf-hero-frame ' + (portrait ? 'pf-hero-portrait' : heroMedia ? 'pf-hero-project' : 'pf-hero-frame-type')}>
                  {heroMedia ? <ProjectImage media={heroMedia} eager compact /> :
                    <div className="pf-monogram" aria-hidden="true">
                      <Icon name="star" />
                      <span>{initials(name)}</span>
                    </div>}
                </div>
                {heroProject && !portrait && <figcaption>
                  {!detailLinks ? <span>{heroProject.title}</span> :
                    <a href={basePath + '/projects/' + encodeURIComponent(heroProject.slug)} aria-label={heroProject.title + ' featured project'}>{heroProject.title} <Icon name="arrow" /></a>}
                </figcaption>}
              </figure>
            </div>
          </div>
        </section>

        <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks} />

        {sections.map(({ key }) => {
          if (key === 'work') return (
            <section key={key} className="pf-work pf-dark" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <div className="pf-wrap pf-section-wrap">
                <h2 className="pf-section-title">Selected work</h2>
                {projectGroups.map((group) => group.cards
                  ? <div key={group.projects[0].id} className="pf-work-grid" data-entrance="">
                    {group.projects.map((project) => <WorkCard key={project.id} project={project} basePath={basePath} detailLinks={detailLinks} featured={project === projects[0]} />)}
                  </div>
                  : <div key={group.projects[0].id} className="pf-archive">
                    <h3>Project archive</h3>
                    <ul>{group.projects.map((project) => <ArchiveProject key={project.id} project={project} basePath={basePath} detailLinks={detailLinks} />)}</ul>
                  </div>)}
              </div>
            </section>
          );
          if (key === 'experience') return (
            <section key={key} className="pf-wrap pf-section-wrap pf-split-section" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <h2 className="pf-section-title">Experience</h2>
              <div className="pf-records" data-entrance="">{experiences.map((record) => (
                <article key={record.id}>
                  <ExperienceHeading record={record} />
                  {record.contributions.length > 0 && <ul>{record.contributions.map((item, i) => <li key={i}>{item}</li>)}</ul>}
                </article>
              ))}</div>
            </section>
          );
          if (key === 'about') return <About key={key} id={anchor(key)} content={content} preview={preview} detailLinks={detailLinks} />;
          return (
            <section key={key} className="pf-contact pf-dark" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <div className="pf-wrap pf-section-wrap pf-contact-inner">
                <h2 className="pf-section-title">Let’s work together.</h2>
                {preview ? <div className="pf-contact-links">{email && <p>{email}</p>}{links.map((link, i) => <p key={i}>{link.label}</p>)}</div> :
                  <div className="pf-contact-links">
                    {email && <a className="fv-button fv-button-lime" href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>Send an email <Icon name="arrow" /></a>}
                    {links.map((link, i) => <ExternalLink className="fv-text-link" key={i} url={link.url}>{link.label}</ExternalLink>)}
                  </div>}
              </div>
            </section>
          );
        })}
      </Main>
      <footer className="pf-footer">
        <div className="pf-wrap pf-footer-inner">
          <span>{name}</span>
          {!preview && <><button data-motion-toggle="" type="button" hidden>Reduce motion</button><a href="/">Made with FolioVerse <Icon name="arrow" /></a></>}
        </div>
      </footer>
    </div>
  );
}
