import type { CSSProperties } from 'react';
import { defaultPresentation, type PortfolioContent } from '../../shared/schema';
import { themes } from '../../shared/catalog';
import { mediaUrl } from '../../shared/media';
import { ProjectImage } from './Portfolio';
import { ExperienceHeading } from './ExperienceHeading';
import { ProjectLinks, SocialLinks, publicSocialLinks } from './Links';
import { ResumeSection } from './ResumeSection';
import { credentialContent, projectHref, type PortfolioView } from './immersive/presentation';
import { Certifications } from './Certifications';
import '../../styles/ultra.css';

type Project = PortfolioContent['projects'][number];
type Section = PortfolioContent['sections'][number]['key'];
const sectionTitles: Record<Section, string> = { work: 'Selected work', experience: 'Professional experience', about: 'Expertise & credentials', contact: 'Get in touch' };
const labels: Record<Section, string> = { work: 'Projects', experience: 'Experience', about: 'About', contact: 'Contact' };

function Tags({ values, label }: { values: string[]; label: string }) {
  return values.length > 0 ? <ul className="ultra-tags" aria-label={label}>{values.map((value, i) => <li key={i}>{value}</li>)}</ul> : null;
}

function ProjectCard({ project: p, index, href, interactive }: { project: Project; index: number; href: string; interactive: boolean }) {
  const cover = p.images[0];
  const visual = cover
    ? <ProjectImage media={cover} eager={index === 0} compact />
    : <span className="ultra-project-mark" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>;
  return <article className="ultra-card ultra-project-card" data-project={p.slug} data-featured={p.featured || undefined} data-has-cover={!!cover}>
    {interactive
      ? <a className="ultra-cover" href={href} aria-label={'Read case study: ' + p.title}>{visual}</a>
      : <div className="ultra-cover">{visual}</div>}
    <div className="ultra-card-copy">
      <div className="ultra-project-meta"><span>Project {String(index + 1).padStart(2, '0')}</span>{p.featured && <span className="ultra-feature">Featured</span>}</div>
      <h3>{interactive ? <a href={href}>{p.title}</a> : p.title}</h3>
      {(p.role || p.dates) && <p className="ultra-project-context">{[p.role, p.dates].filter(Boolean).join(' · ')}</p>}
      {p.summary && <p>{p.summary}</p>}
      <Tags values={p.technologies} label="Technologies" />
      {interactive && <div className="ultra-project-actions"><a className="ultra-case-link" href={href}>Explore case study <span aria-hidden="true">↗</span></a><ProjectLinks project={p}/></div>}
    </div>
  </article>;
}

export function UltraPortfolio({ content, basePath, view, preview = false, detailLinks = true, demo = false }: {
  content: PortfolioContent; basePath: string; view: PortfolioView; preview?: boolean; detailLinks?: boolean; demo?: boolean;
}) {
  const { identity, projects, experiences, education, about } = content;
  const { skills, certifications, credentials } = credentialContent(content);
  const links = publicSocialLinks(content);
  const email = content.contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(content.contact.email) ? content.contact.email : '';
  const populated: Record<Section, boolean> = {
    work: !!projects.length, experience: !!experiences.length,
    about: !!(about || skills.length || education.length || certifications.length),
    contact: !!(email || links.length),
  };
  const sections = content.sections.filter(s => s.visible && populated[s.key]);
  const visible = (key: Section) => sections.some(s => s.key === key);
  const settings = content.presentation ?? defaultPresentation;
  const Main = preview && !detailLinks ? 'div' : 'main';
  const theme = themes.find(t => t.key === view);
  const portrait = identity.avatar;
  const custom = settings.custom;
  const style = { '--ultra-user-accent': custom?.accent } as CSSProperties;
  const stats = [
    ...(visible('work') ? [{ value: projects.length, title: 'Projects' }] : []),
    ...(visible('experience') ? [{ value: experiences.length, title: 'Roles' }] : []),
    ...(visible('about') && skills.length ? [{ value: new Set(skills.flatMap(s => s.skills.map(v => v.toLowerCase()))).size, title: 'Skills' }] : []),
    ...(visible('about') && certifications.length ? [{ value: certifications.length, title: 'Certifications' }] : []),
  ];
  const nav = [{ label: 'Home', href: '#ultra-home' }, ...sections.map(s => ({ label: labels[s.key], href: '#ultra-' + s.key })), { label: 'Résumé', href: '#resume' }];
  return <div className="ultra-shell" data-ultra-theme={view} data-ultra-font={custom?.font ?? 'default'} data-ultra-density={custom?.density ?? 'comfortable'} data-ultra-motion={settings.motion} data-ultra-project-layout={settings.projects} style={style}>
    <header className="ultra-top">
      <a href="#ultra-home" className="ultra-brand"><span aria-hidden="true" className="ultra-brand-mark"/><span>{identity.name}</span></a>
      <nav aria-label="Portfolio sections">{nav.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}</nav>
      {detailLinks && <a href={basePath + (demo ? '/recruiter' : '?view=recruiter')} className="ultra-action ultra-recruiter">Recruiter view <span aria-hidden="true">↗</span></a>}
    </header>
    <Main id={preview && !detailLinks ? undefined : 'main-content'} className="ultra-main">
      <section id="ultra-home" className="ultra-hero" data-portrait={!!portrait}>
        <div className="ultra-intro">
          <p className="ultra-kicker"><span className="ultra-dot" aria-hidden="true"/> {theme?.label ?? 'Personal'} / Portfolio</p>
          <h1>{identity.name}</h1>
          <p className="ultra-role">{identity.role}</p>
          {identity.positioning && <p className="ultra-positioning">{identity.positioning}</p>}
          {identity.introduction && <p className="ultra-bio">{identity.introduction}</p>}
          {content.availability && <p className="ultra-availability"><span className="ultra-dot" aria-hidden="true"/>{content.availability}</p>}
          <div className="ultra-actions">
            {visible('work') && <a className="ultra-action primary" href="#ultra-work">Explore projects <span aria-hidden="true">↘</span></a>}
            <a className="ultra-action secondary" href="#resume">View résumé</a>
          </div>
          <SocialLinks links={links} interactive={detailLinks}/>
        </div>
        {portrait && <figure className="ultra-portrait"><img src={mediaUrl(portrait.assetId)} alt={portrait.alt} width={720} height={900} fetchPriority="high" decoding="async"/></figure>}
      </section>
      {(view === 'analyst' || view === 'career' || view === 'developer') && stats.length > 0 &&
        <dl className="ultra-stats" aria-label="Portfolio at a glance">{stats.map(s => <div key={s.title}><dt>{s.title}</dt><dd>{s.value}</dd></div>)}</dl>}
      {sections.map(({ key }, index) => <section key={key} id={'ultra-' + key} className={'ultra-section ultra-section-' + key}>
        <header className="ultra-section-heading"><p className="ultra-kicker">{String(index + 1).padStart(2, '0')} / {labels[key]}</p><h2>{sectionTitles[key]}</h2></header>
        {key === 'work' && <div className="ultra-projects">{projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} href={projectHref(basePath, p.slug, view, demo)} interactive={detailLinks}/>)}</div>}
        {key === 'experience' && <div className="ultra-experience">{experiences.map(e => <article key={e.id} className="ultra-card ultra-card-copy"><ExperienceHeading record={e}/>{e.contributions.length > 0 && <ul className="ultra-contributions">{e.contributions.map((c, i) => <li key={i}>{c}</li>)}</ul>}</article>)}</div>}
        {key === 'about' && <>
          {about && <p className="ultra-about-text">{about}</p>}
          {skills.length > 0 && <div className="ultra-skills">{skills.map(s => <article key={s.id} className="ultra-card ultra-card-copy"><h3>{s.label}</h3><Tags values={s.skills} label={s.label + ' skills'}/></article>)}</div>}
          {(education.length > 0 || certifications.length > 0) && <div className="ultra-credentials">
            {education.length > 0 && <div className="ultra-education"><h3>Education</h3>{education.map(e => <article key={e.id}><h4>{e.qualification}</h4><p>{[e.organisation, e.dates].filter(Boolean).join(' · ')}</p>{e.description && <p>{e.description}</p>}</article>)}</div>}
            {certifications.length > 0 && <div><h3>Certifications</h3><Certifications credentials={credentials} interactive={detailLinks}/></div>}
          </div>}
        </>}
        {key === 'contact' && <div className="ultra-contact-card">
          {email && (detailLinks ? <a className="ultra-email" href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>{email} <span aria-hidden="true">↗</span></a> : <p className="ultra-email">{email}</p>)}
          <SocialLinks links={links} interactive={detailLinks}/>
        </div>}
      </section>)}
      <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks}/>
    </Main>
    <footer className="ultra-footer"><a href="#ultra-home">Back to top ↑</a>{detailLinks && <a href="/">Made with FolioVerse</a>}</footer>
  </div>;
}
