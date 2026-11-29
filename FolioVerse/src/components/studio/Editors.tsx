import { useState, type ChangeEvent, type ReactNode } from "react";
import { Icon } from "../portfolio/Icons";
import type { PortfolioContent } from "../../shared/schema";
import { defaultPresentation, normalizeSlug, type PresentationSettings } from "../../shared/schema";
import { roles, skills, technologies, themes } from "../../shared/catalog";
import { mediaLimits, maximumProjectImages, type AssetKind } from "../../shared/media";
import type { OwnerAsset } from "./api";
import { Check, EditorCard, Field, ListField, TagField, Reorder, reorder, moveAt, newProject, removeAt, replaceAt, sectionNames } from "./EditorFields";
import { CertificateEditor, type UpdatePortfolio } from "./CertificateEditor";

export const editorSections = [
  ["identity", "Identity"],
  ["resume", "Resume"],
  ["projects", "Projects"],
  ["experience", "Experience"],
  ["about", "About"],
  ["social", "Social links"],
  ["contact", "Contact"],
  ["layout", "Layout"],
  ["assets", "Assets"],
  ["ownership", "Ownership"],
] as const;

export type EditorSection = typeof editorSections[number][0];

type Image = NonNullable<PortfolioContent["identity"]["avatar"]>;
type SetField = <K extends keyof PortfolioContent>(key: K, value: PortfolioContent[K] | ((previous: PortfolioContent[K]) => PortfolioContent[K])) => void;
type SetTheme = (theme: PresentationSettings["theme"]) => void;

export interface AssetControls {
  assets: OwnerAsset[];
  uploading: boolean;
  busy: boolean;
  onUpload: (file: File, kind?: AssetKind) => Promise<OwnerAsset | undefined>;
}

function Add({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button className="fv-button fv-add" type="button" onClick={onClick} disabled={disabled}><span aria-hidden="true">+</span>{children}</button>;
}

export function AssetPreview({ asset, alt }: { asset: OwnerAsset; alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <p className="fv-hint" role="status">This image could not be displayed.</p>
    : <img src={`/media/${asset.id}`} alt={alt} width={asset.width} height={asset.height} onError={() => setFailed(true)} />;
}

function AssetPicker({
  label,
  assetId,
  setAssetId,
  media,
  kind,
  alt = "",
  children,
}: {
  label: string;
  assetId?: string;
  setAssetId: (value: string | undefined) => void;
  media: AssetControls;
  kind: AssetKind;
  alt?: string;
  children?: ReactNode;
}) {
  const assets = media.assets.filter((asset) => asset.kind === kind);
  const selectedAsset = assets.find((asset) => asset.id === assetId);
  const logo = kind === "logo";
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const asset = await media.onUpload(file, kind);
    if (asset) setAssetId(asset.id);
  };

  return (
    <div className={logo ? "fv-image-editor fv-logo-editor" : "fv-image-editor"}>
      {selectedAsset && (
        <AssetPreview key={selectedAsset.id} asset={selectedAsset} alt={alt} />
      )}
      <label className="fv-field">
        <span>{label}</span>
        <select value={assetId ?? ""} onChange={(event) => setAssetId(event.target.value || undefined)} disabled={logo && media.busy}>
          <option value="">{logo ? "No logo" : "No image"}</option>
          {assets.map((asset, index) => <option key={asset.id} value={asset.id}>{logo ? "Logo" : "Image"} {index + 1} ({asset.width} × {asset.height})</option>)}
        </select>
      </label>
      <label className="fv-upload fv-button">
        <span>{media.uploading ? "Processing image…" : logo ? "Upload company logo" : "Upload an image"}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={media.busy || assets.length >= mediaLimits[kind].count} />
      </label>
      {children}
    </div>
  );
}

function ImageEditor({
  label,
  selection,
  setSelection,
  media,
}: {
  label: string;
  selection?: Image;
  setSelection: (value: Image | undefined) => void;
  media: AssetControls;
}) {
  return (
    <AssetPicker label={label} kind="image" media={media} assetId={selection?.assetId} alt={selection?.alt}
      setAssetId={(assetId) => setSelection(assetId ? { assetId, alt: selection?.alt || label } : undefined)}>
      {selection && (
        <Field
          label="Image description"
          value={selection.alt}
          onChange={(alt) => setSelection({ ...selection, alt })}
          maxLength={240}
          hint="Describe what someone would miss if they couldn’t see this image."
        />
      )}
    </AssetPicker>
  );
}

function Identity({ draft, setField, media }: { draft: PortfolioContent; setField: SetField; media: AssetControls }) {
  const { identity } = draft;
  const set = (key: keyof PortfolioContent["identity"], value: string | Image | undefined) => setField("identity", (previous) => ({ ...previous, [key]: value }));
  return <>
    <div className="fv-editor-inputs">
      <Field label="Display name" value={identity.name} onChange={(value) => set("name", value)} maxLength={80} />
      <Field label="Professional role" suggestions={roles} value={identity.role} onChange={(value) => set("role", value)} maxLength={100} />
      <Field label="Positioning statement" value={identity.positioning} onChange={(value) => set("positioning", value)} maxLength={160} placeholder="The one idea you want visitors to remember" multiline />
      <Field label="Introduction" value={identity.introduction} onChange={(value) => set("introduction", value)} maxLength={1200} placeholder="A short introduction to you and your work" multiline />
      <Field label="Availability" value={draft.availability} onChange={(value) => setField("availability", value)} maxLength={100} hint="Leave empty to omit this line." />
    </div>
    <ImageEditor label="Portrait or identity image" selection={identity.avatar} setSelection={(value) => set("avatar", value)} media={media} />
  </>;
}

function Projects({ draft, setField, media }: { draft: PortfolioContent; setField: SetField; media: AssetControls }) {
  const { projects } = draft;
  type Project = PortfolioContent["projects"][number];
  const update = (id: string, changes: Partial<Project> | ((previous: Project) => Partial<Project>)) => setField("projects", (previous) => previous.map((item) => (
    item.id === id ? { ...item, ...(typeof changes === "function" ? changes(item) : changes) } : item
  )));
  const narratives = [
    ["Problem and constraints", "problem"],
    ["Your specific contribution", "contribution"],
    ["Technical or design decisions", "decisions"],
    ["Outcomes", "outcomes"],
    ["Lessons or next steps", "lessons"],
  ] as const;
  const [featureError, setFeatureError] = useState("");
  return <>
    <p className="fv-hint">Start with a project title and short summary. Expand a project to edit it. Everything else is optional. Feature up to three projects. The order below is the order visitors will see after publishing.</p>
    <Reorder labels={projects.map(p=>p.title)} onMove={(from,to)=>setField("projects",current=>reorder(current,from,to))}/>
    {projects.map((project, index) => (
      <EditorCard key={project.id} title={project.title || `Project ${index + 1}`} initiallyOpen={index === 0 || project.title === "Untitled project"} onRemove={() => setField("projects", removeAt(projects, index))}>
        <div className="fv-editor-inputs">
          <Field label="Project title" value={project.title} onChange={(title) => update(project.id, { title })} maxLength={110} />
          <label className="fv-field"><span>Case study URL slug</span><input value={project.slug} onChange={(event) => update(project.id, { slug: event.target.value })} onBlur={(event) => update(project.id, { slug: normalizeSlug(event.target.value) })} maxLength={32} autoCapitalize="none" spellCheck={false} /></label>
          <Field placeholder="What does this project do, and who is it for?" label="Project summary" value={project.summary} onChange={(summary) => update(project.id, { summary })} maxLength={360} multiline />
          <Field placeholder="e.g. Developer, designer, analyst" label="Project role" suggestions={roles} value={project.role} onChange={(role) => update(project.id, { role })} maxLength={100} />
          <Field placeholder="e.g. Jan 2026 – Mar 2026" label="Project dates" value={project.dates} onChange={(dates) => update(project.id, { dates })} maxLength={80} />
          <TagField label="Technologies" value={project.technologies} onChange={(technologies) => update(project.id, { technologies })} maxLength={50} suggestions={technologies} />
          {narratives.map(([label, key]) => <Field key={key} label={label} value={project[key]} onChange={(value) => update(project.id, { [key]: value })} maxLength={1800} multiline />)}
          <fieldset className="fv-project-workflow">
            <legend>Conceptual workflow</legend>
            <p className="fv-hint">Add up to six real stages of your project. The published diagram is labeled as a conceptual workflow.</p>
            {(project.workflow ?? []).map((step, stepIndex) => <div className="fv-workflow-step" key={stepIndex}>
              <Field label={`Stage ${stepIndex + 1} title`} value={step.title} maxLength={70} onChange={(title) => update(project.id, (item) => ({ workflow: replaceAt(item.workflow ?? [], stepIndex, { ...step, title }) }))} />
              <Field label={`Stage ${stepIndex + 1} description`} value={step.description} maxLength={400} onChange={(description) => update(project.id, (item) => ({ workflow: replaceAt(item.workflow ?? [], stepIndex, { ...step, description }) }))} multiline />
              <button type="button" className="fv-text-button" onClick={() => update(project.id, (item) => ({ workflow: removeAt(item.workflow ?? [], stepIndex) }))}>Remove stage {stepIndex + 1}</button>
            </div>)}
            <Add disabled={(project.workflow?.length ?? 0) >= 6} onClick={() => update(project.id, (item) => ({ workflow: [...(item.workflow ?? []), { title: "", description: "" }] }))}>Add workflow stage</Add>
          </fieldset>
          <fieldset className="fv-project-workflow">
            <legend>Project links</legend>
            <Field placeholder="https://github.com/username/repository" label="GitHub repository / Source code URL" value={project.sourceUrl} onChange={(sourceUrl) => update(project.id, { sourceUrl })} maxLength={400} type="url" hint="Optional. Paste the public GitHub repository or other source/project URL, including https://." />
            <Field placeholder="https://your-project.example.com" label="Live website / Demo URL" value={project.liveUrl} onChange={(liveUrl) => update(project.id, { liveUrl })} maxLength={400} type="url" hint="Optional. Paste the deployed application URL, including https://. Empty links are hidden." />
          </fieldset>
          <Check checked={project.featured} onChange={(featured) => {
            if (featured && projects.filter((item) => item.featured).length >= 3) {
              setFeatureError("Up to three projects can be featured. Unfeature a project first.");
              return;
            }
            setFeatureError("");
            update(project.id, { featured });
          }}>Feature this project</Check>
        </div>
        <div className="fv-image-list">
          <Reorder labels={project.images.map((im,i)=>`${i===0?"Cover":"Gallery"}: ${im.alt}`)} onMove={(from,to)=>update(project.id,current=>({images:reorder(current.images,from,to)}))}/>
          {project.images.map((image, imageIndex) => (
            <ImageEditor key={imageIndex} label={imageIndex === 0 ? "Opening image" : `Gallery image ${imageIndex}`} selection={image} media={media} setSelection={(changed) => {
              update(project.id, (current) => {
                const position = current.images.findIndex((item) => item.assetId === image.assetId && item.alt === image.alt);
                if (position < 0) return {};
                return { images: changed ? replaceAt(current.images, position, changed) : removeAt(current.images, position) };
              });
            }} />
          ))}
          {project.images.length < maximumProjectImages && <ImageEditor label={project.images.length ? "Add gallery image" : "Opening image"} media={media} setSelection={(image) => {
            if (image) update(project.id, (current) => ({ images: [...current.images, image] }));
          }} />}
        </div>
        {featureError && <p className="fv-error" role="alert">{featureError}</p>}
      </EditorCard>
    ))}
    <Add onClick={() => setField("projects", [...projects, newProject(projects)])} disabled={projects.length >= 12}>Add project</Add>
  </>;
}

function Experience({ draft, setField, media }: { draft: PortfolioContent; setField: SetField; media: AssetControls }) {
  const { experiences } = draft;
  return <>
    <Reorder labels={experiences.map(e=>e.organisation||e.role||"Experience")} onMove={(from,to)=>setField("experiences",current=>reorder(current,from,to))}/>
    {experiences.map((experience, index) => {
      const update = (changes: Partial<typeof experience>) => setField("experiences", (current) =>
        current.map((item) => item.id === experience.id ? { ...item, ...changes } : item));
      return <EditorCard key={experience.id} title={experience.organisation || experience.role || `Experience ${index + 1}`} onRemove={() => setField("experiences", (current) => current.filter(({ id }) => id !== experience.id))}>
        <div className="fv-editor-inputs">
          <Field label="Organisation" value={experience.organisation} onChange={(organisation) => update({ organisation })} maxLength={110} />
          <Field label="Role" suggestions={roles} value={experience.role} onChange={(role) => update({ role })} maxLength={100} />
          <Field label="Dates" value={experience.dates} onChange={(dates) => update({ dates })} maxLength={80} />
          <ListField label="Contributions" value={experience.contributions} onChange={(contributions) => update({ contributions })} maxLength={1800} hint="One contribution per line." />
        </div>
        <AssetPicker label="Company logo" kind="logo" media={media} assetId={experience.logoAssetId}
          setAssetId={(logoAssetId) => update({ logoAssetId })} />
      </EditorCard>;
    })}
    <Add onClick={() => setField("experiences", [...experiences, { id: crypto.randomUUID(), organisation: "", role: "", dates: "", contributions: [] }])} disabled={experiences.length >= 12}>Add experience</Add>
  </>;
}

function About({ draft, setField, media, updateDraft }: { draft: PortfolioContent; setField: SetField; media: AssetControls; updateDraft: UpdatePortfolio }) {
  const { capabilities, education } = draft;
  return <>
    <Field label="About you" value={draft.about} onChange={(value) => setField("about", value)} maxLength={1800} multiline />
    <h3>Capabilities</h3>
    {capabilities.map((capability, index) => (
      <EditorCard key={capability.id} title={capability.label || `Capability ${index + 1}`} onRemove={() => setField("capabilities", removeAt(capabilities, index))}>
        <div className="fv-editor-inputs">
          <Field label="Capability name" value={capability.label} onChange={(label) => setField("capabilities", replaceAt(capabilities, index, { ...capability, label }))} maxLength={80} />
          <TagField label="Skills" value={capability.skills} onChange={(skills) => setField("capabilities", replaceAt(capabilities, index, { ...capability, skills }))} maxLength={60} suggestions={skills} />
        </div>
      </EditorCard>
    ))}
    <Add onClick={() => setField("capabilities", [...capabilities, { id: crypto.randomUUID(), label: "", skills: [] }])} disabled={capabilities.length >= 8}>Add capability group</Add>
    <h3>Education</h3>
    {education.map((entry, index) => {
      const update = (key: keyof typeof entry, value: string) => setField("education", replaceAt(education, index, { ...entry, [key]: value }));
      return <EditorCard key={entry.id} title={entry.organisation || entry.qualification || `Education ${index + 1}`} onRemove={() => setField("education", removeAt(education, index))}>
        <div className="fv-editor-inputs">
          <Field label="Institution" value={entry.organisation} onChange={(value) => update("organisation", value)} maxLength={110} />
          <Field label="Qualification" value={entry.qualification} onChange={(value) => update("qualification", value)} maxLength={110} />
          <Field label="Dates" value={entry.dates} onChange={(value) => update("dates", value)} maxLength={80} />
          <Field label="Details" value={entry.description} onChange={(value) => update("description", value)} maxLength={600} multiline />
        </div>
      </EditorCard>;
    })}
    <Add onClick={() => setField("education", [...education, { id: crypto.randomUUID(), organisation: "", qualification: "", dates: "", description: "" }])} disabled={education.length >= 8}>Add education</Add>
    <h3>Certifications</h3>
    <CertificateEditor draft={draft} updateDraft={updateDraft} renderImage={(props) => <ImageEditor {...props} media={media} />} />
  </>;
}

function Contact({ draft, setField }: { draft: PortfolioContent; setField: SetField }) {
  const { contact } = draft;
  return <>
    <Field label="Email address" value={contact.email} onChange={(email) => setField("contact", { ...contact, email })} maxLength={254} type="email" />
    <Check checked={contact.showEmail} onChange={(showEmail) => setField("contact", { ...contact, showEmail })}>Show my email address publicly</Check>
  </>;
}

function Social({ draft, setField }: { draft: PortfolioContent; setField: SetField }) {
  const { contact } = draft;
  const updateLinks = (change: (links: typeof contact.links) => typeof contact.links) =>
    setField("contact", (previous) => ({ ...previous, links: change(previous.links) }));
  const add = (label: string) => updateLinks((links) => [...links, { label, url: "" }]);
  const full = contact.links.length >= 8;
  return <>
    <p className="fv-hint">These links appear near the top of your published portfolio and in Recruiter View while Contact is visible in Layout.</p>
    {contact.links.map((link, index) => (
      <EditorCard key={index} title={link.label || `Link ${index + 1}`} onRemove={() => updateLinks((links) => removeAt(links, index))}>
        <div className="fv-editor-inputs">
          <Field label="Link label" value={link.label} onChange={(label) => updateLinks((links) => replaceAt(links, index, { ...links[index], label }))} maxLength={60} />
          <Field label="Link URL" value={link.url} onChange={(url) => updateLinks((links) => replaceAt(links, index, { ...links[index], url }))} maxLength={400} type="url" />
        </div>
      </EditorCard>
    ))}
    <div className="fv-actions">
      <Add onClick={() => add("LinkedIn")} disabled={full}>Add LinkedIn</Add>
      <Add onClick={() => add("GitHub")} disabled={full}>Add GitHub</Add>
      <Add onClick={() => add("")} disabled={full}>Add other link</Add>
    </div>
  </>;
}

function Layout({ draft, setField, setTheme }: { draft: PortfolioContent; setField: SetField; setTheme: SetTheme }) {
  const { sections } = draft;
  const settings = draft.presentation ?? defaultPresentation;
  const update = <K extends keyof PresentationSettings>(key: K, value: PresentationSettings[K]) =>
    setField("presentation", (previous) => ({ ...(previous ?? defaultPresentation), [key]: value }));
  return <>
    <div className="fv-editor-inputs fv-presentation-settings">
      <label className="fv-field"><span id="fv-theme-label">Portfolio theme</span><select aria-labelledby="fv-theme-label" value={settings.theme} onChange={(event) => setTheme(event.target.value as PresentationSettings["theme"])}>
        {themes.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}
      </select></label>
      <label className="fv-field"><span id="fv-palette-label">Immersive accent palette</span><select aria-labelledby="fv-palette-label" value={settings.palette} onChange={(event) => update("palette", event.target.value as PresentationSettings["palette"])}>
        <option value="ion">Ion blue</option><option value="ultraviolet">Ultraviolet</option><option value="tide">Cyan tide</option>
      </select></label>
      <label className="fv-field"><span id="fv-motion-label">Animation intensity</span><select aria-labelledby="fv-motion-label" value={settings.motion} onChange={(event) => update("motion", event.target.value as PresentationSettings["motion"])}>
        <option value="full">Full</option><option value="subtle">Subtle</option><option value="off">Off</option>
      </select></label>
      <label className="fv-field"><span id="fv-project-layout-label">Project presentation</span><select aria-labelledby="fv-project-layout-label" value={settings.projects} onChange={(event) => update("projects", event.target.value as PresentationSettings["projects"])}>
        <option value="exhibition">Alternating exhibition</option><option value="gallery">Editorial gallery</option>
      </select></label>
    </div>
    {settings.theme !== "classic" && settings.theme !== "immersive" && <fieldset className="fv-project-workflow"><legend>Theme customization</legend>
      <label className="fv-field"><span>Accent color</span><input type="color" value={settings.custom?.accent??"#325dc7"} onChange={e=>update("custom",{font:settings.custom?.font??"default",density:settings.custom?.density??"comfortable",accent:e.target.value})}/></label>
      <button type="button" className="fv-button" onClick={()=>update("custom",undefined)}>Reset theme customization</button>
      <label className="fv-field"><span>Typography</span><select value={settings.custom?.font??"default"} onChange={e=>update("custom",{...settings.custom,density:settings.custom?.density??"comfortable",font:e.target.value as NonNullable<PresentationSettings["custom"]>["font"]})}><option value="default">Theme default</option><option value="sans">Modern sans</option><option value="serif">Editorial serif</option><option value="mono">Monospace</option></select></label>
      <label className="fv-field"><span>Layout spacing</span><select value={settings.custom?.density??"comfortable"} onChange={e=>update("custom",{...settings.custom,font:settings.custom?.font??"default",density:e.target.value as NonNullable<PresentationSettings["custom"]>["density"]})}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
    </fieldset>}
    <p className="fv-hint">Save the theme to your draft. Publish changes when you want visitors to see it.</p>
    <p className="fv-hint">Choose the order of sections and what’s included when you publish. A hidden section’s content stays in your draft.</p>
    <ul className="fv-layout-list">
      {sections.map((section, index) => (
        <li key={section.key}>
          <Check checked={section.visible} onChange={(visible) => setField("sections", replaceAt(sections, index, { ...section, visible }))}>{sectionNames[section.key]}</Check>
          <div className="fv-actions">
            <button type="button" className="fv-button fv-order" aria-label={`Move ${sectionNames[section.key]} up`} disabled={index === 0} onClick={() => setField("sections", moveAt(sections, index, -1))}><Icon name="down" className="fv-rotate-up" /></button>
            <button type="button" className="fv-button fv-order" aria-label={`Move ${sectionNames[section.key]} down`} disabled={index === sections.length - 1} onClick={() => setField("sections", moveAt(sections, index, 1))}><Icon name="down" /></button>
          </div>
        </li>
      ))}
    </ul>
  </>;
}

export function ContentEditor({ section, draft, setField, setTheme, media, updateDraft }: { section: Exclude<EditorSection, "assets" | "ownership" | "resume">; draft: PortfolioContent; setField: SetField; setTheme: SetTheme; media: AssetControls; updateDraft: UpdatePortfolio; }) {
  switch (section) {
    case "identity": return <Identity draft={draft} setField={setField} media={media} />;
    case "projects": return <Projects draft={draft} setField={setField} media={media} />;
    case "experience": return <Experience draft={draft} setField={setField} media={media} />;
    case "about": return <About draft={draft} setField={setField} media={media} updateDraft={updateDraft} />;
    case "social": return <Social draft={draft} setField={setField} />;
    case "contact": return <Contact draft={draft} setField={setField} />;
    case "layout": return <Layout draft={draft} setField={setField} setTheme={setTheme} />;
  }
}
