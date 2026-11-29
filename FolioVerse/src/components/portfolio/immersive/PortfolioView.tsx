import { defaultPresentation, type PortfolioContent } from '../../../shared/schema';
import { mediaUrl } from '../../../shared/media';
import { Icon } from '../Icons';
import { portfolioNavigation, ResumeSection } from '../ResumeSection';
import { ExternalLink, ProjectLinks, publicSocialLinks, SocialLinks } from '../Links';
import { ExperienceHeading } from '../ExperienceHeading';
import Portfolio, { ProjectImage } from '../Portfolio';
import { UltraPortfolio } from '../UltraPortfolio';
import { SignaturePortfolio } from '../signature/SignaturePortfolio';
import { isSignatureTheme } from '../../../shared/signature';
import { chapterNames, credentialContent, projectHref, viewHref, views, type PortfolioView as View } from './presentation';
import { Certifications } from '../Certifications';
import type { Credential } from '../../../shared/certifications';
import { Workflow } from './Workflow';
import '../../../styles/recruiter.css';

type Project = PortfolioContent['projects'][number];
type Section = PortfolioContent['sections'][number]['key'];
interface ViewProps {
  content: PortfolioContent;
  basePath: string;
  view: View;
  demo?: boolean;
  preview?: boolean;
  detailLinks?: boolean;
}

function MainLink({ href, project, enabled }: { href: string; project: Project; enabled: boolean }) {
  return enabled
    ? <a href={href}>{project.title}</a>
    : <>{project.title}</>;
}

function ViewPicker({ basePath, view, demo = false, preview = false }: { basePath: string; view: View; demo?: boolean; preview?: boolean }) {
  const options = preview
    ? views.map(({ key, label }) => ({ key, label, href: viewHref(basePath, key, demo) }))
    : [
        { key: 'portfolio', label: 'Portfolio', href: demo && view !== 'classic' && !basePath.startsWith('/demo/themes/') ? '/demo/immersive' : basePath },
        { key: 'recruiter', label: 'Recruiter View', href: viewHref(basePath, 'recruiter', demo) },
      ];
  const active = preview || view === 'recruiter' ? view : 'portfolio';
  return <nav className="im-view-picker" aria-label="Portfolio presentation">
    {options.map(({ key, label, href }) => <a key={key} href={href} aria-current={key === active ? 'page' : undefined}>{label}</a>)}
  </nav>;
}

function visibleChapters(content: PortfolioContent) {
  const { skills, certifications, credentials } = credentialContent(content);
  const email = content.contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(content.contact.email) ? content.contact.email : '';
  const links = publicSocialLinks(content);
  const populated: Record<Section, boolean> = {
    work: !!content.projects.length,
    experience: !!content.experiences.length,
    about: !!(content.about || skills.length || certifications.length || content.education.length),
    contact: !!(email || links.length),
  };
  const chapters = content.sections.filter(({ key, visible }) => visible && populated[key]);
  return { chapters, email, links, skills, certifications, credentials };
}

function ordinal(value: number) {
  return String(value).padStart(2, '0');
}

function needsCompactName(name: string) {
  return name.length > 34 || /\p{L}{16}/u.test(name);
}

function ProjectExhibition({ projects, basePath, demo, enabled, layout }: { projects: Project[]; basePath: string; demo?: boolean; enabled: boolean; layout: 'exhibition' | 'gallery' }) {
  return <div className="im-exhibition" data-project-layout={layout}>
    {projects.map((project, index) => {
      const cover = project.images[0];
      const href = projectHref(basePath, project.slug, 'immersive', demo);
      return <article className="im-project" id={'im-project-' + project.slug} data-project={project.slug} data-scene={index % 4} key={project.id}>
        <div className="im-project-visual" data-im-reveal>
          <div className="im-project-frame">
            {cover ? <ProjectImage media={cover} /> : <div className="im-project-placeholder" aria-hidden="true"><span /></div>}
          </div>
          <span className="im-project-number" aria-hidden="true">{ordinal(index + 1)}</span>
          {cover && /conceptual/i.test(cover.alt) && <p className="im-media-caption">Conceptual illustration</p>}
        </div>
        <div className="im-project-content">
          <p className="im-kicker">{project.featured ? 'Featured project' : 'Project'}{project.dates ? ' / ' + project.dates : ''}</p>
          <h3><MainLink href={href} project={project} enabled={enabled} /></h3>
          {project.summary && <p>{project.summary}</p>}
          {!!project.technologies.length && <ul className="im-technologies" aria-label="Technologies">
            {project.technologies.map((item, i) => <li key={i}>{item}</li>)}
          </ul>}
          {enabled && <>
            <a className="im-detail-link" href={href} aria-label={'Read case study: ' + project.title}>Read case study <Icon name="arrow" /></a>
            <ProjectLinks project={project} />
          </>}
        </div>
        <Workflow steps={project.workflow} />
      </article>;
    })}
  </div>;
}

function Career({ experiences }: { experiences: PortfolioContent['experiences'] }) {
  return <ol className="im-timeline" data-im-timeline>
    {experiences.map((record) => <li key={record.id}>
      <div className="im-milestone-mark" aria-hidden="true" />
      <div data-im-reveal>
        <ExperienceHeading record={record} />
        {!!record.contributions.length && <ul>{record.contributions.map((text, index) => <li key={index}>{text}</li>)}</ul>}
      </div>
    </li>)}
  </ol>;
}

function Technology({ skills, projects }: { skills: PortfolioContent['capabilities']; projects: Project[] }) {
  const association = (skill: string) => {
    const key = skill.trim().toLocaleLowerCase('en-US');
    return projects.filter(({ technologies }) => technologies.some((technology) => technology.trim().toLocaleLowerCase('en-US') === key));
  };
  return <section className="im-knowledge" aria-labelledby="im-technology">
    <h3 id="im-technology">Technology universe</h3>
    <div className="im-constellation" data-im-skills>
      {skills.map((group) => <div className="im-skill-group" key={group.id}>
        <h4>{group.label}</h4>
        <ul>{group.skills.map((skill, index) => {
          const matches = association(skill);
          return <li key={index}>
            <span data-im-skill-static={matches.length > 0 ? '' : undefined}>{skill}</span>
            {matches.length > 0 && <button hidden type="button" aria-pressed="false" data-im-skill={skill} data-im-matches={matches.map(({ slug }) => slug).join(' ')}>{skill}</button>}
          </li>;
        })}</ul>
      </div>)}
      <div className="im-skill-feedback" data-im-feedback hidden>
        <p role="status" data-im-skill-status />
        <ul data-im-related aria-label="Matching projects" />
        <button className="im-clear" type="button" data-im-clear>Clear selection</button>
      </div>
    </div>
  </section>;
}

function Credentials({ education, credentials, interactive }: { education: PortfolioContent['education']; credentials: Credential[]; interactive: boolean }) {
  return <>
    {education.length > 0 && <section className="im-credentials" aria-labelledby="im-education">
      <h3 id="im-education">Education</h3>
      <ul>{education.map((item) => <li key={item.id}>
        <div><h4>{item.qualification}</h4><p>{item.organisation}</p>{item.description && <p>{item.description}</p>}</div>
        {item.dates && <p className="im-kicker">{item.dates}</p>}
      </li>)}</ul>
    </section>}
    {credentials.length > 0 && <section className="im-credentials im-certifications" aria-labelledby="im-certifications">
      <h3 id="im-certifications">Certifications</h3>
      <Certifications credentials={credentials} interactive={interactive} />
    </section>}
  </>;
}

function Contact({ email, links }: { email: string; links: PortfolioContent['contact']['links'] }) {
  return <div className="im-contact-links">
    {email && <a className="im-primary" href={'mailto:' + encodeURIComponent(email).replace('%40', '@')}>Send an email <Icon name="arrow" /></a>}
    {links.map(({ label, url }, index) => <ExternalLink key={index} url={url} className="im-secondary">{label}</ExternalLink>)}
  </div>;
}

function Immersive({ content, basePath, demo, preview, detailLinks = true }: ViewProps) {
  const settings = content.presentation ?? defaultPresentation;
  const { identity } = content;
  const { chapters, email, links, skills, credentials } = visibleChapters(content);
  const visible = (key: Section) => chapters.some((section) => key === section.key);
  const navigation = portfolioNavigation('#im-opening', (key) => '#im-' + key, visible);
  const projects = content.projects;
  const embedded = preview && !detailLinks;
  const Main = embedded ? 'div' : 'main';

  return <div className="im-shell" data-folioverse-immersive data-palette={settings.palette} data-motion={settings.motion} data-im-embedded={embedded || undefined}>
    <header className="im-top">
      <div className="im-wrap im-top-inner">
        <a className="im-wordmark" href="#im-opening"><span className="im-mark" aria-hidden="true" /><span>{identity.name}</span></a>
        <nav className="im-nav" aria-label="Portfolio sections">
          {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        {detailLinks && <ViewPicker basePath={basePath} view="immersive" demo={demo} preview={preview} />}
      </div>
      <progress className="im-progress" max="100" value="0" aria-label="Reading progress" />
    </header>
    <Main id={embedded ? undefined : 'main-content'}>
      <section className="im-hero" id="im-opening" data-im-hero>
        <div className="im-wrap im-opening">
          <div className="im-intro">
            {demo && <p className="im-kicker im-opening-label"><span />Sample portfolio · fictional content</p>}
            <h1 data-long-name={needsCompactName(identity.name) || undefined}>{identity.name}</h1>
            <p className="im-role">{identity.role}</p>
            <SocialLinks links={links} interactive={detailLinks} />
            {identity.positioning && <p className="im-positioning">{identity.positioning}</p>}
            {identity.introduction && <p className="im-bio">{identity.introduction}</p>}
            <div className="im-actions">
              {chapters[0] && <a className="im-primary" data-im-magnet href={'#im-' + chapters[0].key}>
                {chapters[0].key === 'work' ? 'Explore the work' : 'Explore the portfolio'} <Icon name="down" />
              </a>}
              <a className="im-secondary" href="#resume">Résumé <Icon name="arrow" /></a>
            </div>
            {content.availability && <p className="im-availability"><span />{content.availability}</p>}
          </div>
          <div className={'im-visual' + (identity.avatar ? ' im-with-portrait' : '')} data-im-visual>
            <div className="im-orbit-fallback" aria-hidden="true"><i /><i /><i /><b /></div>
            <canvas className="im-canvas" data-im-canvas aria-hidden="true" />
            {identity.avatar && <figure className="im-portrait">
              <img src={mediaUrl(identity.avatar.assetId)} alt={identity.avatar.alt} width="720" height="900" decoding="async" fetchPriority="high" />
            </figure>}
          </div>
        </div>
        {chapters[0] && <div className="im-wrap im-next"><a href={'#im-' + chapters[0].key}><span /><span>Scroll to {chapterNames[chapters[0].key].toLowerCase()}</span></a></div>}
      </section>
      <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks} />
      {chapters.map(({ key }, index) => (
        <section className={'im-section im-section-' + key} id={'im-' + key} key={key}>
          <div className="im-wrap">
            <div className="im-section-heading">
              <p className="im-kicker">{ordinal(index + 1)} <span>/</span> {chapterNames[key]}</p>
              <h2>{{ work: 'Project exhibition', experience: 'Career journey', about: 'Expertise', contact: 'Let’s work together.' }[key]}</h2>
            </div>
            {key === 'work' && <ProjectExhibition projects={projects} basePath={basePath} demo={demo} enabled={detailLinks} layout={settings.projects} />}
            {key === 'experience' && <Career experiences={content.experiences} />}
            {key === 'about' && <div className="im-about">
              {content.about && <p className="im-about-text">{content.about}</p>}
              {skills.length > 0 && <Technology skills={skills} projects={visible('work') ? projects : []} />}
              <Credentials education={content.education} credentials={credentials} interactive={detailLinks} />
            </div>}
            {key === 'contact' && <Contact email={email} links={links} />}
          </div>
        </section>
      ))}
    </Main>
    <footer className="im-footer"><div className="im-wrap">
      <a href="#im-opening">Back to top <Icon name="arrow" /></a>
      {!preview && <button type="button" data-motion-toggle="" hidden>Reduce motion</button>}
    </div></footer>
  </div>;
}

function Recruiter({ content, basePath, demo, preview, detailLinks = true }: ViewProps) {
  const { identity, experiences, projects, education } = content;
  const { chapters, email, links, skills, certifications, credentials } = visibleChapters(content);
  const visible = (key: Section) => chapters.some((section) => section.key === key);
  const Main = preview && !detailLinks ? 'div' : 'main';
  const navigation = portfolioNavigation('#im-recruiter-opening', (key) => '#recruiter-' + key, visible);
  const headshot = identity.avatar;
  const initials = identity.name.trim().split(/\s+/u).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase();
  const bio = identity.introduction || identity.positioning;
  const hasCredentials = skills.length || certifications.length || education.length;
  const summary = visible('about') && (content.about !== bio || !hasCredentials) ? content.about : '';
  const showAside = visible('about');

  return <div className="im-recruiter">
    <header className="rv-top">
      <div className="rv-wrap rv-top-inner">
        <a className="rv-brand" href="#im-recruiter-opening">{identity.name}</a>
        <nav className="rv-navigation" aria-label="Portfolio sections">
          {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        {detailLinks && <ViewPicker basePath={basePath} view="recruiter" demo={demo} preview={preview} />}
      </div>
    </header>
    <Main id={Main === 'main' ? 'main-content' : undefined}>
      <div className="rv-wrap">
        <header className="rv-hero" id="im-recruiter-opening">
          <div className="rv-hero-copy">
            {demo && <p className="rv-demo">Sample portfolio · fictional content</p>}
            <h1 data-long-name={needsCompactName(identity.name) || undefined}>{identity.name}</h1>
            <p className="rv-role">{identity.role}</p>
            <SocialLinks links={links} interactive={detailLinks} />
            {bio && <p className="rv-intro">{bio}</p>}
            <div className="rv-actions">
              <a className="rv-button" href="#resume">View résumé <Icon name="down" /></a>
              {visible('experience') && <a className="rv-jump" href="#recruiter-experience">View experience <Icon name="down" /></a>}
            </div>
          </div>
          <div className="rv-portrait">
            {headshot
              ? <img src={mediaUrl(headshot.assetId)} alt={headshot.alt} width="274" height="306" decoding="async" />
              : <span aria-hidden="true">{initials}</span>}
          </div>
        </header>
        <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks} resumeQuery={demo ? '' : '?view=recruiter'} />
        <div className={'rv-layout' + (showAside && (visible('experience') || visible('work')) ? '' : ' rv-layout-single')}>
          <div className="rv-career">
            {visible('experience') && <section className="rv-chapter" id="recruiter-experience">
              <h2>Experience</h2>
              <ol className="rv-experience">
                {experiences.map((record) => <li key={record.id}>
                  <ExperienceHeading record={record} />
                  {record.contributions.length > 0 && <ul>{record.contributions.map((line, index) => <li key={index}>{line}</li>)}</ul>}
                </li>)}
              </ol>
            </section>}
            {visible('work') && <section className="rv-chapter" id="recruiter-work">
              <h2>Projects</h2>
              <div className="rv-projects">{projects.map((project) => <article key={project.id}>
                {project.images[0] && <div className="rv-project-cover"><ProjectImage media={project.images[0]} /></div>}
                <div className="rv-project-copy">
                  <h3><MainLink href={projectHref(basePath, project.slug, 'recruiter', demo)} project={project} enabled={detailLinks} /></h3>
                  {project.summary && <p>{project.summary}</p>}
                  {project.technologies.length > 0 && <ul aria-label="Technologies">{project.technologies.map((technology, index) => <li key={index}>{technology}</li>)}</ul>}
                  {detailLinks && <ProjectLinks project={project} />}
                </div>
              </article>)}</div>
            </section>}
          </div>
          {showAside && <aside className="rv-aside" id="recruiter-about" aria-label="About and credentials">
            {summary && <section><h2>About</h2><p>{summary}</p></section>}
            {skills.length > 0 && <section><h2>Skills</h2><dl className="rv-skills">{skills.map((group) => <div key={group.id}>
              <dt>{group.label}</dt><dd>{group.skills.join(' · ')}</dd>
            </div>)}</dl></section>}
            {education.length > 0 && <section className="rv-training"><h2>Education</h2>{education.map((record) => <article key={record.id}>
              <h3>{record.qualification}</h3><p>{record.organisation}</p>
              {record.dates && <p className="rv-date">{record.dates}</p>}{record.description && <p>{record.description}</p>}
            </article>)}</section>}
            {certifications.length > 0 && <section><h2>Certifications</h2><Certifications credentials={credentials} interactive={detailLinks} /></section>}
          </aside>}
        </div>
        {visible('contact') && <section className="rv-contact" id="recruiter-contact"><h2>Contact</h2><Contact email={email} links={links} /></section>}
      </div>
    </Main>
  </div>;
}

export default function PortfolioView(props: ViewProps) {
  if (props.view === 'immersive') return <Immersive {...props} />;
  if (props.view === 'recruiter') return <Recruiter {...props} />;
  if (isSignatureTheme(props.view)) return <SignaturePortfolio {...props} view={props.view} />;
  if (props.view !== 'classic') return <UltraPortfolio {...props} />;
  const { content, basePath, demo, preview, detailLinks = !preview } = props;
  return <Portfolio { ...{ content, basePath, demo, preview, detailLinks } } standalone={preview && detailLinks}
    viewPicker={detailLinks && <ViewPicker basePath={basePath} view="classic" demo={demo} preview={preview} />} />;
}
