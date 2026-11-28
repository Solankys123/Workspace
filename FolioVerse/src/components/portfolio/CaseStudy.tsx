import type { PortfolioContent } from '../../shared/schema';
import { ExternalLink, ProjectImage } from './Portfolio';
import { Icon } from './Icons';
import { Workflow } from './immersive/Workflow';
import { projectHref, viewHref, type PortfolioView } from './immersive/presentation';
import '../../styles/immersive.css';

type Project = PortfolioContent['projects'][number];

export function CaseStudy({ project, next, basePath, demo = false, immersive = false, view = immersive ? 'immersive' : 'classic' }: { project: Project; next?: Project; basePath: string; demo?: boolean; immersive?: boolean; view?: PortfolioView }) {
  const [hero, ...gallery] = project.images;
  const details = [
    ['The problem', project.problem],
    ['My contribution', project.contribution],
    [view === 'immersive' ? 'Architecture and design decisions' : 'Design decisions', project.decisions],
    ['Outcomes', project.outcomes],
    ['Lessons and next steps', project.lessons],
  ].filter(([, body]) => body);

  return (
    <div className={'pf-case' + (view === 'immersive' ? ' im-case' : view === 'classic' ? ' pf-case-classic' : '')}>
      {demo && <div className="pf-case-demo"><div className="wrap">Sample portfolio · fictional content</div></div>}
      <header className="wrap pf-case-bar"><a className="fv-text-link" href={view === 'classic' ? basePath : viewHref(basePath, view, demo)}><Icon name="left" /> Back to portfolio</a></header>
      <main className="wrap pf-case-main" id="main-content">
        <header className="pf-case-heading">
          <p className="fv-eyebrow">Project case study</p>
          <h1>{project.title}</h1>
          {project.summary && <p className="pf-case-summary">{project.summary}</p>}
          {(project.role || project.dates || project.technologies.length > 0) &&
            <dl className="pf-case-data">
              {project.role && <div><dt>Role</dt><dd>{project.role}</dd></div>}
              {project.dates && <div><dt>When</dt><dd>{project.dates}</dd></div>}
              {project.technologies.length > 0 && <div><dt>Technologies</dt><dd>{project.technologies.join(' · ')}</dd></div>}
            </dl>}
          {(project.liveUrl || project.sourceUrl) && <div className="pf-case-links">
            <ExternalLink className="fv-button fv-button-dark" url={project.liveUrl}>Live project</ExternalLink>
            <ExternalLink className="fv-button fv-button-outline" url={project.sourceUrl}>Source code</ExternalLink>
          </div>}
        </header>
        {hero ? <figure className="pf-case-hero-image">
          <ProjectImage media={hero} eager />
          {hero.alt && <figcaption>{hero.alt}</figcaption>}
        </figure> :
          <div className="pf-case-type" aria-hidden="true"><span>{project.title}</span><Icon name="star" /></div>}
        {details.length > 0 && <div className="pf-case-narrative">
          {details.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
        </div>}
        <Workflow steps={project.workflow} />
        {gallery.length > 0 && <section className="pf-case-gallery">
          <h2>Project details</h2>
          <div className="pf-case-gallery-grid">{gallery.map((media, i) => <figure key={i}><ProjectImage media={media} />{media.alt && <figcaption>{media.alt}</figcaption>}</figure>)}</div>
        </section>}
        {next && <a className="pf-case-next" href={projectHref(basePath, next.slug, view, demo)}>
          <span><span className="fv-eyebrow">Next project</span><strong>{next.title}</strong></span><Icon name="arrow" />
        </a>}
      </main>
      <DetailFooter />
    </div>
  );
}

export function DetailFooter() {
  return <footer className="wrap pf-detail-footer"><a className="fv-text-link" href="/">Made with FolioVerse <Icon name="arrow" /></a><button type="button" data-motion-toggle="" hidden>Reduce motion</button></footer>;
}
