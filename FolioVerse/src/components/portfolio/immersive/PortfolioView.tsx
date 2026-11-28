import { defaultPresentation, type PortfolioContent } from '../../../shared/schema';
import { Icon } from '../Icons';
import { portfolioNavigation, ResumeSection } from '../ResumeSection';
import Portfolio, { ExternalLink, ProjectImage, mediaUrl, safeExternal } from '../Portfolio';
import { chapterNames, credentialContent, projectHref, viewHref, views, type PortfolioView as View } from './presentation';
import { Workflow } from './Workflow';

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

function ViewPicker({ basePath, view, demo = false }: { basePath: string; view: View; demo?: boolean }) {
  return <nav className="im-view-picker" aria-label="Portfolio presentation">
    {views.map(({ key, label }) => <a key={key} href={viewHref(basePath, key, demo)} aria-current={key === view ? 'page' : undefined}>{label}</a>)}
  </nav>;
}

function visibleChapters(content: PortfolioContent) {
  const { skills, certifications } = credentialContent(content);
  const email = content.contact.showEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(content.contact.email) ? content.contact.email : '';
  const links = content.contact.links.filter(({ label, url }) => label && safeExternal(url));
  const populated: Record<Section, boolean> = {
    work: !!content.projects.length,
    experience: !!content.experiences.length,
    about: !!(content.about || skills.length || certifications.length || content.education.length),
    contact: !!(email || links.length),
  };
  const chapters = content.sections.filter(({ key, visible }) => visible && populated[key]);
  return { chapters, email, links, skills, certifications };
}

function ordinal(value: number) {
  return String(value).padStart(2, '0');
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
          {enabled && <a className="im-detail-link" href={href} aria-label={'Read case study: ' + project.title}>Read case study <Icon name="arrow" /></a>}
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
      {record.dates && <p className="im-kicker">{record.dates}</p>}
      <div data-im-reveal>
        <h3>{record.role}</h3>
        <p className="im-organisation">{record.organisation}</p>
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

function Credentials({ education, certifications }: { education: PortfolioContent['education']; certifications: string[] }) {
  return <>
    {education.length > 0 && <section className="im-credentials" aria-labelledby="im-education">
      <h3 id="im-education">Education</h3>
      <ul>{education.map((item) => <li key={item.id}>
        <div><h4>{item.qualification}</h4><p>{item.organisation}</p>{item.description && <p>{item.description}</p>}</div>
        {item.dates && <p className="im-kicker">{item.dates}</p>}
      </li>)}</ul>
    </section>}
    {certifications.length > 0 && <section className="im-credentials im-certifications" aria-labelledby="im-certifications">
      <h3 id="im-certifications">Certifications</h3>
      <ul>{certifications.map((item) => <li key={item}><Icon name="star" /><p>{item}</p></li>)}</ul>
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
  const { chapters, email, links, skills, certifications } = visibleChapters(content);
  const visible = (key: Section) => chapters.some((section) => key === section.key);
  const navigation = portfolioNavigation('#im-opening', (key) => '#im-' + key, visible);
  const projects = [...content.projects.filter(({ featured }) => featured), ...content.projects.filter(({ featured }) => !featured)];
  const embedded = preview && !detailLinks;
  const Main = embedded ? 'div' : 'main';

  return <div className="im-shell" data-folioverse-immersive data-palette={settings.palette} data-motion={settings.motion} data-im-embedded={embedded || undefined}>
    <header className="im-top">
      <div className="im-wrap im-top-inner">
        <a className="im-wordmark" href="#im-opening"><span className="im-mark" aria-hidden="true" />{identity.name}</a>
        <nav className="im-nav" aria-label="Portfolio sections">
          {navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        {detailLinks && <ViewPicker basePath={basePath} view="immersive" demo={demo} />}
      </div>
      <progress className="im-progress" max="100" value="0" aria-label="Reading progress" />
    </header>
    <Main id={embedded ? undefined : 'main-content'}>
      <section className="im-hero" id="im-opening" data-im-hero>
        <div className="im-wrap im-opening">
          <div className="im-intro">
            {demo && <p className="im-kicker im-opening-label"><span />Sample portfolio · fictional content</p>}
            <h1>{identity.name}</h1>
            <p className="im-role">{identity.role}</p>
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
              <Credentials education={content.education} certifications={certifications} />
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
  const { identity } = content;
  const { chapters, email, links, skills, certifications } = visibleChapters(content);
  const Main = preview && !detailLinks ? 'div' : 'main';
  const navigation = portfolioNavigation('#im-recruiter-opening', (key) => '#recruiter-' + key,
    (key) => chapters.some((section) => section.key === key));
  return <div className="im-recruiter">
    <header className="im-recruiter-top">
      <div className="im-wrap">
        <a href="#im-recruiter-opening">{identity.name}</a>
        <nav className="im-nav" aria-label="Portfolio sections">{navigation.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}</nav>
        {detailLinks && <ViewPicker basePath={basePath} view="recruiter" demo={demo} />}
      </div>
    </header>
    <Main className="im-wrap im-recruiter-main" id={Main === 'main' ? 'main-content' : undefined}>
      <header className="im-recruiter-opening" id="im-recruiter-opening">
        <div>
          {demo && <p className="im-kicker">Sample portfolio · fictional content</p>}
          <h1>{identity.name}</h1>
          <p className="im-recruiter-role">{identity.role}</p>
          {(identity.introduction || identity.positioning) && <p>{identity.introduction || identity.positioning}</p>}
          <a className="im-secondary" href="#resume">Résumé <Icon name="arrow" /></a>
        </div>
        {identity.avatar && <img src={mediaUrl(identity.avatar.assetId)} alt={identity.avatar.alt} width="134" height="154" loading="eager" decoding="async" />}
      </header>
      <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks} />
      {chapters.map(({ key }) => <section className="im-recruiter-section" id={'recruiter-' + key} key={key}>
        <h2>{{ work: 'Projects', experience: 'Experience', about: 'Skills and credentials', contact: 'Contact' }[key]}</h2>
        {key === 'work' && <div className="im-recruiter-projects">{content.projects.map((project) => <article key={project.id}>
          <h3><MainLink href={projectHref(basePath, project.slug, 'recruiter', demo)} project={project} enabled={detailLinks} /></h3>
          {project.summary && <p>{project.summary}</p>}
          {!!project.technologies.length && <p>{project.technologies.join(' · ')}</p>}
        </article>)}</div>}
        {key === 'experience' && <Career experiences={content.experiences} />}
        {key === 'about' && <>
          {content.about && <p>{content.about}</p>}
          <div className="im-recruiter-skills">{skills.map((group) => <div key={group.id}><h3>{group.label}</h3><p>{group.skills.join(' · ')}</p></div>)}</div>
          <Credentials education={content.education} certifications={certifications} />
        </>}
        {key === 'contact' && <Contact email={email} links={links} />}
      </section>)}
    </Main>
  </div>;
}

export default function PortfolioView(props: ViewProps) {
  if (props.view === 'immersive') return <Immersive {...props} />;
  if (props.view === 'recruiter') return <Recruiter {...props} />;
  const { content, basePath, demo, preview, detailLinks = !preview } = props;
  return <>
    {detailLinks && <div className="im-classic-bar"><ViewPicker basePath={basePath} view="classic" demo={demo} /></div>}
    <Portfolio { ...{ content, basePath, demo, preview, detailLinks } } standalone={preview && detailLinks} />
  </>;
}
