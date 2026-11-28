import { themes } from "../../shared/catalog";
import type { PortfolioContent, PresentationSettings } from "../../shared/schema";
import type { EditorSection } from "./Editors";
export function checklist(d: PortfolioContent, student: boolean): {label:string; done:boolean; section:EditorSection}[] {
  return [
    {label:"Name and role",done:!!(d.identity.name.trim() && d.identity.role.trim()),section:"identity"},
    {label:"Introduction",done:!!d.identity.introduction.trim(),section:"identity"},
    {label:"Portrait",done:!!d.identity.avatar,section:"identity"},
    {label:"Project showcase",done:d.projects.some(p=>p.title.trim() && p.title!=="Untitled project" && p.summary.trim()),section:"projects"},
    {label:"Project link",done:d.projects.some(p=>!!(p.liveUrl||p.sourceUrl)),section:"projects"},
    {label:"Skills",done:d.capabilities.some(c=>c.label.trim() && c.skills.some(s=>s.trim())),section:"about"},
    {label:student?"Education":"Experience or education",done:!!(d.education.some(e=>e.organisation.trim()&&e.qualification.trim())||(!student&&d.experiences.some(e=>e.organisation.trim()&&e.role.trim()))),section:student?"about":"experience"},
    {label:"Professional link",done:d.contact.links.some(l=>!!l.url.trim()),section:"social"}
  ];
}
export function Completion({draft,student,onStudent,onSection}:{draft:PortfolioContent;student:boolean;onStudent:(v:boolean)=>void;onSection:(v:EditorSection)=>void}){
 const items=checklist(draft,student); const score=Math.round(100*items.filter(i=>i.done).length/items.length);
 return <details className="fv-smart-panel"><summary>Profile completion: {score}%</summary><progress max={100} value={score} aria-label="Recommended profile completeness"/><p className="fv-hint">Recommendations, not publishing requirements. You can skip anything that does not apply.</p><label className="fv-check"><input type="checkbox" checked={student} onChange={e=>onStudent(e.target.checked)}/> Student / fresher guidance</label>{student&&<p>Focus on coursework, projects, skills and education. Employment history is optional.</p>}<ul className="fv-completion-list">{items.map(i=><li key={i.label}><button type="button" className="fv-text-button" onClick={()=>onSection(i.section)}>{i.done?"✓":"○"} {i.label}</button></li>)}</ul></details>
}
export function Templates({theme,onTheme,onRecruiter}:{theme:PresentationSettings["theme"];onTheme:(v:PresentationSettings["theme"])=>void;onRecruiter:()=>void}){
 return <div className="fv-template-grid">{themes.map(t=><button type="button" key={t.key} className="fv-template-card" aria-pressed={theme===t.key} onClick={()=>onTheme(t.key)}><span className={"fv-template-art fv-template-"+t.key}><i/><i/><i/></span><strong>{t.label}</strong><small>{t.audience} · {theme===t.key?"Selected":"Use theme"}</small></button>)}<button type="button" className="fv-template-card" onClick={onRecruiter}><strong>Recruiter</strong><small>Preview only</small></button></div>
}
export function PublishReview({draft,student,onCancel,onConfirm,busy}:{draft:PortfolioContent;student:boolean;onCancel:()=>void;onConfirm:()=>void;busy:boolean}){
 const missing=checklist(draft,student).filter(i=>!i.done);
 return <section className="fv-smart-panel" aria-labelledby="fv-review-title"><h2 id="fv-review-title">Review before publishing</h2><p>Anyone with your public URL can view the published sections.</p><ul><li>Email: {draft.contact.showEmail&&draft.contact.email&&draft.sections.some(s=>s.key==="contact"&&s.visible)?"Public":"Hidden"}</li><li>Uploaded résumé: {draft.resumePdf?.share?"Public download":"Not shared"}</li><li>Visible sections: {draft.sections.filter(s=>s.visible).map(s=>s.key).join(", ")||"None"}</li><li>Projects without links: {draft.projects.filter(p=>!p.liveUrl&&!p.sourceUrl).length}</li></ul>{missing.length>0&&<p>Optional improvements: {missing.map(i=>i.label).join(", ")}.</p>}<p>Review your text, images and external links for personal or confidential information. Keep your recovery key private.</p><div className="fv-actions"><button type="button" className="fv-button" onClick={onCancel}>Back to editing</button><button type="button" className="fv-button fv-primary" disabled={busy} onClick={onConfirm}>Confirm publish</button></div></section>
}
