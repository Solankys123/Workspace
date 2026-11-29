import { presentationStyle } from '../../shared/presentation-style';
import type { PortfolioContent, PresentationSettings } from '../../shared/schema';
import { isSignatureTheme } from '../../shared/signature';
import { ProjectImage } from './Portfolio';
import { ProjectLinks } from './Links';
import { Icon } from './Icons';
import { Workflow } from './immersive/Workflow';
import { projectHref, viewHref, type PortfolioView } from './immersive/presentation';
import '../../styles/immersive.css';
import '../../styles/case-study.css';
import '../../styles/ultra.css';
import '../../styles/signature.css';
import '../../styles/signature-case.css';

type Project = PortfolioContent['projects'][number];

export function CaseStudy({ project, next, basePath, demo = false, immersive = false, view = immersive ? 'immersive' : 'classic', presentation }: { project: Project; next?: Project; basePath: string; demo?: boolean; immersive?: boolean; view?: PortfolioView; presentation?: PresentationSettings }) {
  const [hero, ...gallery] = project.images;
  const ultra = view !== 'classic' && view !== 'immersive' && view !== 'recruiter';
  const signature = isSignatureTheme(view);
  const custom = presentation?.custom;
  const details = [
    ['The problem', project.problem],
    ['My contribution', project.contribution],
    [view === 'immersive' ? 'Architecture and design decisions' : 'Design decisions', project.decisions],
    ['Outcomes', project.outcomes],
    ['Lessons and next steps', project.lessons],
  ].filter(([, body]) => body);

  return (
    <div className={'pf-case' + (view === 'immersive' ? ' im-case' : ultra ? ' ultra-case' : ' pf-case-classic') + (signature ? ' sig-case' : '')} data-ultra-theme={ultra ? view : undefined} data-ultra-font={ultra ? custom?.font : undefined} data-signature-theme={signature ? view : undefined} data-signature-font={signature ? custom?.font : undefined} style={ultra ? presentationStyle(presentation, 'case') : undefined}>
      {demo && <div className="pf-case-demo"><div className="wrap">Sample portfolio · fictional content</div></div>}
      <header className="wrap pf-case-bar"><a className="fv-text-link" href={view === 'classic' ? basePath : viewHref(basePath, view, demo)}><Icon name="left" /> Back to portfolio</a></header>
      <main className="wrap pf-case-main" id="main-content">
        <header className="pf-case-heading">
          <p className="fv-eyebrow">Project / Case study {project.featured ? " / Featured" : ""}</p>
          <h1>{project.title}</h1>
          {project.summary && <p className="pf-case-summary">{project.summary}</p>}
          {(project.role || project.dates) &&
            <dl className="pf-case-data">
              {project.role && <div><dt>Role</dt><dd>{project.role}</dd></div>}
              {project.dates && <div><dt>When</dt><dd>{project.dates}</dd></div>}
              
            </dl>}
          <ProjectLinks project={project} className="pf-case-links" />
          {project.technologies.length > 0 && <ul className="pf-case-tech" aria-label="Technology stack">{project.technologies.map(tech => <li key={tech}>{tech}</li>)}</ul>}
        </header>
        {hero ? <figure className="pf-case-hero-image pf-device-frame">
          <a className="pf-case-media-link" data-gallery-image="" href={hero.assetId.startsWith("/demo/") ? hero.assetId : `/media/${encodeURIComponent(hero.assetId)}`} target="_blank" rel="noopener noreferrer" aria-label="Open full-size project cover"><ProjectImage media={hero} eager /></a>
          {hero.alt && <figcaption>{hero.alt}</figcaption>}
        </figure> :
          <div className="pf-case-type" aria-hidden="true"><Icon name="star" /></div>}
        {details.length > 0 && <div className="pf-case-story"><nav className="pf-case-index" aria-label="Case study contents"><p className="fv-eyebrow">In this case study</p>{details.map(([title], i) => <a key={title} href={`#chapter-${i+1}`}><span>{String(i+1).padStart(2,"0")}</span>{title}</a>)}</nav><div className="pf-case-narrative">{details.map(([title, body], i) => <section id={`chapter-${i+1}`} key={title}><span className="pf-case-chapter-number">{String(i+1).padStart(2,"0")} /</span><h2>{title}</h2><p>{body}</p></section>)}</div></div>}
        <Workflow steps={project.workflow} />
        {gallery.length > 0 && <section className="pf-case-gallery">
          <h2>Project gallery</h2>
          <div className="pf-case-gallery-grid">{gallery.map((media, i) => <figure key={i}><a className="pf-case-media-link" data-gallery-image="" href={media.assetId.startsWith("/demo/") ? media.assetId : `/media/${encodeURIComponent(media.assetId)}`} target="_blank" rel="noopener noreferrer" aria-label={`Open full-size gallery image ${i+1}`}><ProjectImage media={media} /></a>{media.alt && <figcaption>{media.alt}</figcaption>}</figure>)}</div>
        </section>}
        {next && <a className="pf-case-next" href={projectHref(basePath, next.slug, view, demo)}>
          <span><span className="fv-eyebrow">Next project</span><strong>{next.title}</strong></span><Icon name="arrow" />
        </a>}
      </main>
      {hero && <dialog id="fv-gallery-dialog" aria-label="Full-screen project image"><button type="button" data-gallery-close>Close ×</button><img alt="" data-gallery-full/><div className="fv-gallery-controls"><button type="button" data-gallery-prev>Previous</button><button type="button" data-gallery-zoom>Zoom</button><button type="button" data-gallery-next>Next</button></div></dialog>}<DetailFooter />
    </div>
  );
}

export function DetailFooter() {
  return <footer className="wrap pf-detail-footer"><a className="fv-text-link" href="/">Made with FolioVerse <Icon name="arrow" /></a><button type="button" data-motion-toggle="" hidden>Reduce motion</button></footer>;
}
