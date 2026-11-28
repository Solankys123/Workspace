import { useId, useRef, type ReactNode } from "react";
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
  hint?: string;
  type?: "text" | "email" | "url";
  multiline?: boolean;
}) {
  const id = useId();
  const description = hint ? id + "-hint" : undefined;
  return (
    <div className="fv-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea id={id} aria-describedby={description} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} rows={4} />
      ) : (
        <input id={id} aria-describedby={description} type={type} value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} autoComplete="off" />
      )}
      {hint && <span id={description} className="fv-hint">{hint}</span>}
    </div>
  );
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
