import type { ReactNode } from 'react';
import type { PortfolioContent } from '../../shared/schema';
import { Icon } from './Icons';

type Project = PortfolioContent['projects'][number];
type Media = Project['images'][number];
type Section = PortfolioContent['sections'][number]['key'];

const label: Record<Section, string> = { work: 'Work', experience: 'Experience', about: 'About', contact: 'Contact' };
const chapter: Record<Section, string> = { work: 'Selected work', experience: 'Experience', about: 'About', contact: 'Contact' };

export function mediaUrl(assetId: string) {
  if (assetId.startsWith('/demo/')) return assetId;
  return '/media/' + encodeURIComponent(assetId);
}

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

export function safeExternal(url: string) {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && !parsed.username && !parsed.password ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function ExternalLink({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  const href = safeExternal(url);
  return href ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<Icon name="arrow" /></a> : null;
}

function initials(name: string) {
  return name.trim().split(/\s+/u).filter(Boolean).slice(0, 2).map((part) => [...part][0]).join('').toLocaleUpperCase() || 'FV';
}

function WorkCard({ project, basePath, preview, detailLinks, featured }: { project: Project; basePath: string; preview: boolean; detailLinks: boolean; featured?: boolean }) {
  return (
    <article className={'pf-work-card' + (featured ? ' pf-work-card-large' : '')}>
      {!detailLinks ?
        <div className="pf-project-link">
          <WorkCardContents project={project} />
        </div> :
        <a href={basePath + '/projects/' + encodeURIComponent(project.slug)} className="pf-project-link" aria-label={'Read the ' + project.title + ' case study'}>
          <WorkCardContents project={project} />
        </a>
      }
      {(project.technologies.length > 0 || safeExternal(project.liveUrl) || safeExternal(project.sourceUrl)) && (
        <div className="pf-project-extra">
          {project.technologies.length > 0 && <ul className="pf-tags" aria-label="Technologies">{project.technologies.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          {!preview && <div className="pf-project-links"><ExternalLink url={project.liveUrl}>Live project</ExternalLink><ExternalLink url={project.sourceUrl}>Source</ExternalLink></div>}
        </div>
      )}
    </article>
  );
}

function WorkCardContents({ project }: { project: Project }) {
  return (
    <>
      <div className="pf-project-frame">
        {project.images[0] ? <ProjectImage media={project.images[0]} /> :
          <div className="pf-project-fallback">
            <Icon name="star" />
            <span>{project.title || 'Untitled project'}</span>
          </div>}
      </div>
      <div className="pf-project-info">
        <div>
          {(project.role || project.dates) && <p className="fv-eyebrow">{[project.role, project.dates].filter(Boolean).join(' · ')}</p>}
          <h3>{project.title || 'Untitled project'}</h3>
          {project.summary && <p>{project.summary}</p>}
        </div>
        <span className="pf-project-arrow" aria-hidden="true"><Icon name="arrow" /></span>
      </div>
    </>
  );
}

export default function Portfolio({
  content, basePath, demo = false, preview = false, standalone = false, detailLinks = !preview,
}: {
  content: PortfolioContent;
  basePath: string;
  demo?: boolean;
  preview?: boolean;
  standalone?: boolean;
  detailLinks?: boolean;
}) {
  const { identity, contact, projects, experiences, capabilities, education, certifications = [] } = content;
  const name = identity.name || 'Your name';
  const email = contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(contact.email) ? contact.email : '';
  const links = contact.links.filter((link) => link.label && safeExternal(link.url));
  const hasContent: Record<Section, boolean> = {
    work: projects.length > 0,
    experience: experiences.length > 0,
    about: !!content.about || capabilities.length > 0 || education.length > 0 || certifications.length > 0,
    contact: !!email || links.length > 0,
  };
  const sections = content.sections.filter((section) => section.visible && hasContent[section.key]);
  const visible = (key: Section) => sections.some((section) => section.key === key);
  const anchor = (key: string) => preview ? 'preview-' + key : key;
  const featured = projects.filter((project) => project.featured).slice(0, 3);
  if (!featured.length && projects[0]) featured.push(projects[0]);
  const archive = projects.filter((project) => !featured.includes(project));
  const heroProject = visible('work') ? featured.find((project) => project.images.length > 0) : undefined;
  const portrait = identity.avatar;
  const heroMedia = portrait || heroProject?.images[0];
  const topSection = visible('work') ? 'work' : sections[0]?.key;
  const showResume = visible('experience') || visible('work') || visible('about');
  const Main = preview && !standalone ? 'div' : 'main';

  return (
    <div className="pf-site">
      {demo && <div className="pf-demo-band"><div className="pf-wrap"><span>Sample portfolio · fictional content</span><a href="/"><span className="pf-band-made">Made with </span>FolioVerse <Icon name="arrow" /></a></div></div>}
      <header className="pf-header">
        <div className="pf-wrap pf-header-inner">
          <a className="pf-identity" href={'#' + (preview && !standalone ? anchor('main-content') : 'main-content')}>
            <span className="pf-initials" aria-hidden="true">{initials(name)}</span><span>{name}</span>
          </a>
          {sections.length > 0 && (
            <>
              <nav className="pf-main-nav" aria-label="Portfolio" data-section-nav={preview ? undefined : ''}>
                {sections.map(({ key }) => <a key={key} href={'#' + anchor(key)}>{label[key]}</a>)}
              </nav>
              <details className="public-menu pf-mobile-menu">
                <summary aria-label="Portfolio menu"><Icon name="menu" className="menu-open-icon" /><Icon name="close" className="menu-close-icon" /></summary>
                <nav aria-label="Mobile portfolio">
                  {sections.map(({ key }) => <a key={key} href={'#' + anchor(key)}>{label[key]} <Icon name="arrow" /></a>)}
                </nav>
              </details>
            </>
          )}
        </div>
      </header>

      <Main id={preview && !standalone ? anchor('main-content') : 'main-content'}>
        <section className="pf-wrap pf-hero" aria-label="Introduction">
          <div className="pf-hero-copy">
            <p className="fv-eyebrow pf-hero-owner"><span></span>{name}</p>
            <h1>{identity.positioning || name}</h1>
            {identity.role && <p className="pf-role">{identity.role}</p>}
            {identity.introduction && <p className="pf-intro">{identity.introduction}</p>}
            <div className="pf-hero-actions">
              {topSection && <a className="fv-button fv-button-dark" href={'#' + anchor(topSection)}>{topSection === 'work' ? 'View selected work' : label[topSection]} <Icon name="down" /></a>}
              {showResume && detailLinks && <a className="fv-text-link" href={basePath + '/resume'}>Résumé <Icon name="arrow" /></a>}
            </div>
            {content.availability && <p className="pf-available"><span aria-hidden="true"></span>{content.availability}</p>}
          </div>
          <div className="pf-hero-media">
            <figure>
              <div className={'pf-hero-frame' + (heroMedia ? '' : ' pf-hero-frame-type')}>
                {heroMedia ? <ProjectImage media={heroMedia} eager compact /> :
                  <div className="pf-monogram" aria-hidden="true">
                    <Icon name="star" />
                    <span>{initials(name)}</span>
                  </div>}
              </div>
              <figcaption>
                <span>{portrait ? name : heroProject ? heroProject.title : identity.role || 'Portfolio'}</span>
                {heroProject && !portrait && (!detailLinks ? <span>Featured project</span> :
                  <a href={basePath + '/projects/' + encodeURIComponent(heroProject.slug)} aria-label={heroProject.title + ' featured project'}>Featured project <Icon name="arrow" /></a>)}
              </figcaption>
            </figure>
          </div>
        </section>

        {sections.map(({ key }, index) => {
          if (key === 'work') return (
            <section key={key} className="pf-work pf-dark" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <div className="pf-wrap pf-section-wrap">
                <Chapter index={index} title={chapter[key]} subtitle={demo ? 'Identity, places, and digital experiences.' : undefined} />
                <div className="pf-work-grid" data-entrance="">
                  {featured.map((project, position) => <WorkCard key={project.id} project={project} basePath={basePath} preview={preview} detailLinks={detailLinks} featured={position === 0} />)}
                </div>
                {archive.length > 0 && <div className="pf-archive">
                  <h3>Project archive</h3>
                  <ul>{archive.map((project) => <li key={project.id}>{!detailLinks ? <span>{project.title}</span> : <a href={basePath + '/projects/' + encodeURIComponent(project.slug)}>{project.title}<Icon name="arrow" /></a>}</li>)}</ul>
                </div>}
              </div>
            </section>
          );
          if (key === 'experience') return (
            <section key={key} className="pf-wrap pf-section-wrap pf-split-section" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <Chapter index={index} title={chapter[key]} />
              <div className="pf-records" data-entrance="">{experiences.map((record) => (
                <article key={record.id}>
                  <div className="pf-record-top"><h3>{record.organisation}</h3>{record.dates && <p>{record.dates}</p>}</div>
                  {record.role && <p className="pf-record-role">{record.role}</p>}
                  {record.contributions.length > 0 && <ul>{record.contributions.map((item, i) => <li key={i}>{item}</li>)}</ul>}
                </article>
              ))}</div>
            </section>
          );
          if (key === 'about') return (
            <section key={key} className="pf-about" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <div className="pf-wrap pf-section-wrap pf-split-section">
                <Chapter index={index} title={chapter[key]} />
                <div className="pf-about-copy" data-entrance="">
                  {content.about && <p className="pf-about-lede">{content.about}</p>}
                  {capabilities.length > 0 && <div className="pf-capabilities">
                    {capabilities.map((group) => <div key={group.id}><h3>{group.label}</h3><ul>{group.skills.map((skill, i) => <li key={i}>{skill}</li>)}</ul></div>)}
                  </div>}
                  {education.length > 0 && <div className="pf-records"><h3>Education</h3>{education.map((record) => (
                    <article key={record.id}>
                      <div className="pf-record-top"><h4>{record.organisation}</h4>{record.dates && <p>{record.dates}</p>}</div>
                      {record.qualification && <p className="pf-record-role">{record.qualification}</p>}
                      {record.description && <p>{record.description}</p>}
                    </article>
                  ))}</div>}
                  {certifications.length > 0 && <div className="pf-records"><h3>Certifications</h3><ul>{certifications.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                </div>
              </div>
            </section>
          );
          return (
            <section key={key} className="pf-contact pf-dark" id={anchor(key)} data-chapter={preview ? undefined : ''}>
              <div className="pf-wrap pf-section-wrap pf-contact-inner">
                <Chapter index={index} title="Let’s work together." titleLabel={chapter[key]} />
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

function Chapter({ index, title, subtitle, titleLabel }: { index: number; title: string; subtitle?: string; titleLabel?: string }) {
  return (
    <div className="pf-chapter">
      <p className="fv-eyebrow"><span>{String(index + 1).padStart(2, '0')}</span><span className="pf-chapter-slash">/</span>{titleLabel || title}</p>
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
