import { type CSSProperties } from 'react';
import { defaultPresentation, type PortfolioContent } from '../../shared/schema';
import { themes } from '../../shared/catalog';
import { mediaUrl } from '../../shared/media';
import { ProjectImage } from './Portfolio';
import { ExperienceHeading } from './ExperienceHeading';
import { ProjectLinks, SocialLinks, publicSocialLinks } from './Links';
import { ResumeSection, portfolioNavigation } from './ResumeSection';
import { credentialContent, projectHref, type PortfolioView } from './immersive/presentation';
import '../../styles/ultra.css';

export function UltraPortfolio({content,basePath,view,preview=false,detailLinks=true}:{content:PortfolioContent;basePath:string;view:PortfolioView;preview?:boolean;detailLinks?:boolean}) {
 const {identity,projects,experiences,education,about}=content;
 const {skills,certifications}=credentialContent(content);
 const links=publicSocialLinks(content);
 const email=content.contact.showEmail?content.contact.email:'';
 const visible=(key:PortfolioContent['sections'][number]['key'])=>content.sections.some(s=>s.key===key&&s.visible);
 const sections=content.sections.filter(s=>s.visible);
 const settings=content.presentation??defaultPresentation;
 const nav=portfolioNavigation('#ultra-home',k=>'#ultra-'+k,visible);
 const Main=preview&&!detailLinks?'div':'main';
 const label=themes.find(t=>t.key===view)?.label;
 const portrait=identity.avatar;
 const custom=settings.custom;
 const style={'--ultra-user-accent':custom?.accent,'--ultra-user-font':custom?.font==='serif'?'Georgia, serif':custom?.font==='mono'?'ui-monospace, monospace':custom?.font==='sans'?'system-ui, sans-serif':undefined} as CSSProperties;
 return <div className="ultra-shell" data-ultra-theme={view} data-ultra-density={custom?.density??'comfortable'} data-ultra-motion={settings.motion} style={style}>
  <header className="ultra-top"><a href="#ultra-home" className="ultra-brand">{identity.name}</a><nav aria-label="Portfolio sections">{nav.map(n=><a key={n.href} href={n.href}>{n.label}</a>)}</nav>{detailLinks&&<a href={basePath+'?view=recruiter'} className="ultra-action">Recruiter view</a>}</header>
  <Main id={preview&&!detailLinks?undefined:'main-content'} className="ultra-main">
   <section id="ultra-home" className="ultra-hero"><div className="ultra-intro"><p className="ultra-kicker">{label} / Portfolio</p><h1>{identity.name}</h1><p className="ultra-role">{identity.role}</p>{identity.positioning&&<h2>{identity.positioning}</h2>}{identity.introduction&&<p>{identity.introduction}</p>}{content.availability&&<p className="ultra-availability">{content.availability}</p>}<div className="ultra-actions">{visible('work')&&<a className="ultra-action" href="#ultra-work">Explore projects</a>}<a className="ultra-action secondary" href="#resume">View résumé</a></div><SocialLinks links={links} interactive={detailLinks}/></div>
   <div className="ultra-portrait">{portrait?<img src={mediaUrl(portrait.assetId)} alt={portrait.alt} width={720} height={900} fetchPriority="high" decoding="async"/>:<span aria-hidden="true">{identity.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>}</div></section>
   <ResumeSection basePath={basePath} file={content.resumePdf} detailLinks={detailLinks}/>
   {sections.map(({key},index)=><section key={key} id={'ultra-'+key} className="ultra-section"><p className="ultra-kicker">{String(index+1).padStart(2,'0')} / {key}</p><h2>{{work:'Selected projects',experience:'Professional experience',about:'Skills & credentials',contact:'Connect'}[key]}</h2>
   {key==='work'&&<div className="ultra-projects">{projects.map((p,i)=><article key={p.id} className="ultra-card" data-featured={p.featured||undefined}>{p.images[0]&&<div className="ultra-cover"><ProjectImage media={p.images[0]} eager={i===0}/></div>}<div className="ultra-card-copy"><p className="ultra-kicker">{String(i+1).padStart(2,'0')}{p.featured?' / Featured':''}</p><h3>{detailLinks?<a href={projectHref(basePath,p.slug,view)}>{p.title}</a>:p.title}</h3><p>{p.summary}</p><ul className="ultra-tags">{p.technologies.map((t,n)=><li key={n}>{t}</li>)}</ul>{detailLinks&&<><a href={projectHref(basePath,p.slug,view)}>Read case study →</a><ProjectLinks project={p}/></>}</div></article>)}</div>}
   {key==='experience'&&<div className="ultra-experience">{experiences.map(e=><article key={e.id} className="ultra-card ultra-card-copy"><ExperienceHeading record={e}/><ul>{e.contributions.map((c,i)=><li key={i}>{c}</li>)}</ul></article>)}</div>}
   {key==='about'&&<>{about&&<p>{about}</p>}<div className="ultra-skills">{skills.map(s=><article key={s.id} className="ultra-card ultra-card-copy"><h3>{s.label}</h3><ul className="ultra-tags">{s.skills.map((v,i)=><li key={i}>{v}</li>)}</ul></article>)}</div>{education.length>0&&<div className="ultra-education"><h3>Education</h3>{education.map(e=><article key={e.id}><h4>{e.qualification}</h4><p>{e.organisation} · {e.dates}</p><p>{e.description}</p></article>)}</div>}{certifications.length>0&&<><h3>Certifications</h3><ul className="ultra-tags">{certifications.map((c,i)=><li key={i}>{c}</li>)}</ul></>}</>}
   {key==='contact'&&<>{email&&<a href={'mailto:'+email}>{email}</a>}<SocialLinks links={links} interactive={detailLinks}/></>}
   </section>)}
  </Main><footer className="ultra-footer"><a href="#ultra-home">Back to top ↑</a>{detailLinks&&<a href="/">Made with FolioVerse</a>}</footer>
 </div>;
}
