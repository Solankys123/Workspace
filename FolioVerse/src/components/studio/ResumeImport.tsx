import { useState } from "react";
import type { PortfolioContent } from "../../shared/schema";
import { Field, Check } from "./EditorFields";
type Suggestion = {name:string;role:string;email:string;links:{label:string;url:string}[]};
export function parseResumeText(text:string):Suggestion {
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const name=lines[0] && /^[\p{L}][\p{L} .'-]{1,78}$/u.test(lines[0]) ? lines[0] : "";
 const second=lines[1]??"";
 const role=second.length<=100 && !/[@\d]|https?:|linkedin|github/i.test(second)?second:"";
 const email=text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]??"";
 const urls=[...new Set(text.match(/https?:\/\/[^\s<>]+/gi)??[])].map(u=>u.replace(/[),.;]+$/,"")).filter(u=>{try{const v=new URL(u);return !v.username&&!v.password&&v.href.length<=400}catch{return false}});
 const links=urls.filter(u=>/^(www\.)?(github\.com|linkedin\.com)$/i.test(new URL(u).hostname)).map(url=>({label:new URL(url).hostname.includes("github")?"GitHub":"LinkedIn",url})).slice(0,8);
 return {name,role,email,links};
}
export default function ResumeImport({draft,onApply}:{draft:PortfolioContent;onApply:(value:Suggestion)=>void}){
 const [text,setText]=useState("");const [suggestion,setSuggestion]=useState<Suggestion>();const [consent,setConsent]=useState(false);
 return <section className="fv-smart-panel"><h3>Import résumé information</h3><p>Copy text from your résumé PDF and paste it here. Suggestions are processed in this browser, not sent to an external AI service. Scanned PDFs may need manual entry.</p><label className="fv-field"><span>Résumé text</span><textarea value={text} onChange={e=>{setText(e.target.value);setSuggestion(undefined);setConsent(false)}} maxLength={40000} rows={6} placeholder="Paste résumé text here"/></label><button type="button" className="fv-button" disabled={!text.trim()} onClick={()=>{setSuggestion(parseResumeText(text));setConsent(false)}}>Extract suggestions</button>{suggestion&&<div className="fv-editor-inputs"><p>Review each suggested field. Blank fields leave existing values unchanged.</p><Field label="Name" value={suggestion.name} maxLength={80} onChange={name=>{setSuggestion({...suggestion,name});setConsent(false)}}/><Field label="Role" value={suggestion.role} maxLength={100} onChange={role=>{setSuggestion({...suggestion,role});setConsent(false)}}/><Field label="Email (kept private)" value={suggestion.email} maxLength={254} type="email" onChange={email=>{setSuggestion({...suggestion,email});setConsent(false)}}/>{suggestion.links.map((link,i)=><div key={i}><p>{link.label}: {link.url}</p><button type="button" className="fv-text-button" onClick={()=>{setSuggestion({...suggestion,links:suggestion.links.filter((_,j)=>j!==i)});setConsent(false)}}>Skip link</button></div>)}<p className="fv-hint">Current name: {draft.identity.name}; current role: {draft.identity.role}. Existing projects, education, experience and skills are not changed.</p><Check checked={consent} onChange={setConsent}>I reviewed these suggestions and agree to update my draft.</Check><button type="button" className="fv-button fv-primary" disabled={!consent} onClick={()=>{onApply(suggestion);setSuggestion(undefined);setText("");setConsent(false)}}>Apply reviewed information</button></div>}</section>
}
