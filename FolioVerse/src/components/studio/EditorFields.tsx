import { useId, useRef, useState, type ReactNode } from "react";
import { normalizeSlug, type PortfolioContent } from "../../shared/schema";

export const sectionNames = {
  work: "Selected work",
  experience: "Experience",
  about: "About",
  contact: "Contact",
} satisfies Record<PortfolioContent["sections"][number]["key"], string>;

export function Field({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  hint,
  type = "text",
  multiline,
  suggestions,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
  hint?: string;
  type?: "text" | "email" | "url";
  multiline?: boolean;
  suggestions?: readonly string[];
}) {
  const id = useId();
  const description = hint ? id + "-hint" : undefined;
  return (
    <div className="fv-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea id={id} aria-describedby={description} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} rows={4} />
      ) : (
        <input list={suggestions ? id+"-options" : undefined} id={id} aria-describedby={description} type={type} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} autoComplete="off" />
      )}
      {suggestions && <datalist id={id+"-options"}>{suggestions.map(s=><option key={s} value={s}/>)}</datalist>}
      {hint && <span id={description} className="fv-hint">{hint}</span>}
    </div>
  );
}

export function TagField({label,value,onChange,suggestions,maxLength,maxItems=12}:{label:string;value:string[];onChange:(v:string[])=>void;suggestions:readonly string[];maxLength:number;maxItems?:number}) {
 const id=useId(); const [entry,setEntry]=useState(''); const [open,setOpen]=useState(false);
 const matches=suggestions.filter(s=>s.toLowerCase().includes(entry.trim().toLowerCase())&&!value.some(v=>v.toLowerCase()===s.toLowerCase())).slice(0,8);
 function add(raw:string){const next=[...value];for(const item of raw.split(/[,\n]+/)){const v=item.trim();if(v&&v.length<=maxLength&&next.length<maxItems&&!next.some(x=>x.toLowerCase()===v.toLowerCase()))next.push(v);}onChange(next);setEntry('');setOpen(false);}
 return <div className="fv-field"><label htmlFor={id}>{label}</label><div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>{value.map((v,i)=><span key={i} style={{display:'inline-flex',alignItems:'center',gap:6,border:'1px solid currentColor',borderRadius:999,padding:'4px 10px'}}>{v}<button type="button" className="fv-text-button" aria-label={'Remove '+v} onClick={()=>onChange(value.filter((_,n)=>n!==i))}>×</button></span>)}<input id={id} value={entry} maxLength={maxLength} disabled={value.length>=maxItems} placeholder="Type and press Enter" autoComplete="off" onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)} onChange={e=>{setEntry(e.target.value);setOpen(true)}} onPaste={e=>{const v=e.clipboardData.getData('text');if(/[,\n]/.test(v)){e.preventDefault();add(v)}}} onKeyDown={e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();add(entry)}else if(e.key==='Escape')setOpen(false)}}/><button type="button" className="fv-button" disabled={!entry.trim()||value.length>=maxItems} onClick={()=>add(entry)}>Add</button></div>{open&&matches.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:6}}>{matches.map(m=><button key={m} type="button" className="fv-button" onMouseDown={e=>e.preventDefault()} onClick={()=>add(m)}>{m}</button>)}</div>}<span className="fv-hint">{value.length}/{maxItems} · Enter to add a custom tag, or choose a suggestion.</span></div>
}

export function Check({
  children,
  checked,
  onChange,
}: {
  children: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="fv-check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export function ListField({
  label,
  value,
  onChange,
  maxLength,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  maxLength: number;
  hint: string;
}) {
  return (
    <Field
      label={label}
      value={value.join("\n")}
      onChange={(value) => onChange(value.split("\n"))}
      maxLength={maxLength}
      hint={hint}
      multiline
    />
  );
}

export function EditorCard({
  title,
  children,
  onRemove,
  initiallyOpen = true,
}: {
  title: string;
  children: ReactNode;
  onRemove?: () => void;
  initiallyOpen?: boolean;
}) {
  return (
    <details className="fv-editor-card" open={initiallyOpen}>
      <summary><span>{title}</span><span className="fv-details-icon" aria-hidden="true"></span></summary>
      <div className="fv-editor-card-body">
        {children}
        {onRemove && (
          <button className="fv-text-button fv-remove" type="button" onClick={() => { if (window.confirm(`Remove ${title} from your draft?`)) onRemove(); }}>
            Remove {title}
          </button>
        )}
      </div>
    </details>
  );
}

export function replaceAt<T>(values: T[], index: number, value: T) {
  return values.map((existing, current) => current === index ? value : existing);
}

export function removeAt<T>(values: T[], index: number) {
  return values.filter((_, current) => current !== index);
}

export function moveAt<T>(values: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= values.length) return values;
  const changed = [...values];
  const moved = changed[index];
  changed[index] = changed[target];
  changed[target] = moved;
  return changed;
}

export function newProject(projects: PortfolioContent["projects"]): PortfolioContent["projects"][number] {
  const id = crypto.randomUUID();
  return {
    id,
    slug: normalizeSlug(`project-${id.slice(0, 8)}`),
    title: "Untitled project",
    summary: "",
    role: "",
    dates: "",
    technologies: [],
    problem: "",
    contribution: "",
    decisions: "",
    outcomes: "",
    lessons: "",
    images: [],
    liveUrl: "",
    sourceUrl: "",
    featured: projects.filter((project) => project.featured).length < 3,
  };
}

export function Reorder({labels,onMove}:{labels:string[];onMove:(from:number,to:number)=>void}){
 const drag=useRef<number|null>(null);
 if(labels.length<2)return null;
 return <div className="fv-reorder"><p className="fv-hint">Drag using the handle, or use the up/down buttons.</p><ol>{labels.map((label,i)=><li key={i} onDragOver={e=>{if(drag.current!==null)e.preventDefault()}} onDrop={e=>{e.preventDefault();const from=drag.current;drag.current=null;if(from!==null&&from!==i)onMove(from,i)}}><span draggable onDragStart={e=>{drag.current=i;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",String(i))}} onDragEnd={()=>{drag.current=null}} className="fv-grip" aria-hidden="true">⠿</span><span>{label}</span><button type="button" className="fv-button" aria-label={"Move "+label+" up"} disabled={i===0} onClick={()=>onMove(i,i-1)}>↑</button><button type="button" className="fv-button" aria-label={"Move "+label+" down"} disabled={i===labels.length-1} onClick={()=>onMove(i,i+1)}>↓</button></li>)}</ol></div>
}
export function reorder<T>(values:T[],from:number,to:number){if(from<0||from>=values.length||to<0||to>=values.length||from===to)return values;const next=[...values];const [item]=next.splice(from,1);next.splice(to,0,item);return next;}
