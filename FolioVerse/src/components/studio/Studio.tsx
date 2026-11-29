import { useCallback, useEffect, useRef, useState, useReducer } from "react";
import { Icon } from "../portfolio/Icons";
import PortfolioPresentation from "../portfolio/immersive/PortfolioView";
import { portfolioView, views, type PortfolioView } from "../portfolio/immersive/presentation";
import { contentSchema, defaultPresentation, ownerPreviewSnapshot, type PortfolioContent, type PresentationSettings } from "../../shared/schema";
import { api, ApiError, errorText, type OwnerAsset, type OwnerPortfolio, type OwnerSession } from "./api";
import { ContentEditor, editorSections, type EditorSection } from "./Editors";
import { compressImage } from "./media";
import RecoveryKey from "./RecoveryKey";
import { Assets, Ownership, type OwnershipAction } from "./StudioSettings";
import ResumeEditor from "./ResumeEditor";
import ResumeImport from "./ResumeImport";
import { Completion, Templates, PublishReview } from "./SmartBuilder";
import { maximumResumeBytes } from "../../shared/resume";
import type { AssetKind } from "../../shared/media";
import { isSignatureTheme } from "../../shared/signature";

type DraftResult = Pick<OwnerPortfolio, "draftRevision" | "stateVersion">;
type VisibilityResult = Pick<OwnerPortfolio, "stateVersion" | "publishedRevision" | "visibility">;
type Work = "save" | "publish" | "private" | "ownership" | "upload" | "delete-image" | "upload-resume";
const blankLines = (values: string[]) => values.filter((value) => value.trim());

function prepareDraft(content: PortfolioContent) {
  return {
    ...content,
    projects: content.projects.map((item) => ({ ...item, technologies: blankLines(item.technologies) })),
    experiences: content.experiences.map((item) => ({ ...item, contributions: blankLines(item.contributions) })),
    capabilities: content.capabilities.map((item) => ({ ...item, skills: blankLines(item.skills) })),
    certifications: content.certifications && blankLines(content.certifications),
  };
}

function issueText(issue: { path: PropertyKey[]; message: string }) {
  const field = issue.path.map((part) => typeof part === "number" ? String(part + 1) : String(part).replace(/([A-Z])/g, " $1").toLowerCase()).join(" / ");
  return field ? `${field[0].toUpperCase()}${field.slice(1)} — ${issue.message}` : issue.message;
}

export default function Studio() {
  const [session, setSession] = useState<OwnerSession>();
  const [owner, setOwner] = useState<OwnerPortfolio>();
  const [history, dispatchHistory] = useReducer((state:{past:PortfolioContent[];current?:PortfolioContent;future:PortfolioContent[]}, action:{type:"reset"|"edit";value:PortfolioContent|((v:PortfolioContent|undefined)=>PortfolioContent|undefined)}|{type:"undo"|"redo"})=>{
    if(action.type==="undo"){const previous=state.past.at(-1);return previous&&state.current?{past:state.past.slice(0,-1),current:previous,future:[state.current,...state.future]}:state;}
    if(action.type==="redo"){const next=state.future[0];return next&&state.current?{past:[...state.past,state.current].slice(-40),current:next,future:state.future.slice(1)}:state;}
    if(!("value" in action))return state;
    const next=typeof action.value==="function"?action.value(state.current):action.value;
    if(action.type==="reset")return {past:[],current:next,future:[]};
    if(!next||!state.current||JSON.stringify(next)===JSON.stringify(state.current))return state;
    return {past:[...state.past,state.current].slice(-40),current:next,future:[]};
  },{past:[],future:[]});
  const draft=history.current;
  const setDraft=(value:PortfolioContent|((v:PortfolioContent|undefined)=>PortfolioContent|undefined))=>dispatchHistory({type:"edit",value});
  const [device,setDevice]=useState<"desktop"|"tablet"|"mobile">("desktop");
  const [fullPreview,setFullPreview]=useState(false);
  function stepHistory(type:"undo"|"redo"){dispatchHistory({type});setSaveError("");setReview(false);setPreviewMode("");}
  const [savedDraft, setSavedDraft] = useState<PortfolioContent>();
  const [initialStatus, setInitialStatus] = useState<"loading" | "ready" | "signed-out" | "error">("loading");
  const [section, setSection] = useState<EditorSection>("identity");
  const [preview, setPreview] = useState(false);
  const [student, setStudent] = useState(false);
  const [review, setReview] = useState(false);
  const [previewMode, setPreviewMode] = useState<PortfolioView | "">("");
  const [working, setWorking] = useState<Work>();
  const [saveError, setSaveError] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [freshKey, setFreshKey] = useState<string>();
  const [publicUrl, setPublicUrl] = useState("");
  const activeWork = useRef<Work | undefined>(undefined);
  const leaving = useRef(false);
  const editorHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const previewElement = useRef<HTMLDivElement>(null);
  const draftView = draft ? portfolioView(draft, previewMode, true) : "classic";
  const dirty = Boolean(draft && savedDraft && JSON.stringify(draft) !== JSON.stringify(savedDraft));

  const load = useCallback(async (signal?: AbortSignal, initial = false) => {
    try {
      const nextSession = await api<OwnerSession>("owner/session", { signal });
      const portfolio = await api<OwnerPortfolio>("owner/portfolio", { signal });
      setSession(nextSession);
      setOwner(portfolio);
      dispatchHistory({type:"reset",value:portfolio.content});
      setSavedDraft(portfolio.content);
      setSaveError("");
      setActionError("");
      setPublicUrl(new URL("/u/" + portfolio.slug, window.location.origin).href);
      setInitialStatus("ready");
    } catch (failure) {
      if (signal?.aborted) return;
      if (initial && failure instanceof ApiError && failure.status === 401) {
        setInitialStatus("signed-out");
      } else {
        setActionError(errorText(failure));
        if (initial) setInitialStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, true);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    const element = previewElement.current;
    if (draftView !== "immersive" || !element) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import("../portfolio/immersive/motion").then(({ mountPortfolioMotion }) => {
      if (!cancelled) dispose = mountPortfolioMotion(element);
    });
    return () => { cancelled = true; dispose?.(); };
  }, [draft, draftView, preview]);

  useEffect(() => {
    const element = previewElement.current;
    if (!isSignatureTheme(draftView) || !element) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import("../portfolio/signature/motion").then(({ mountSignatureMotion }) => {
      if (!cancelled) dispose = mountSignatureMotion(element);
    });
    return () => { cancelled = true; dispose?.(); };
  }, [draft, draftView, preview]);

  useEffect(() => {
    if (!dirty && !freshKey) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, freshKey]);

  function start(operation: Work) {
    if (activeWork.current) return false;
    activeWork.current = operation;
    setWorking(operation);
    setActionError("");
    setFeedback("");
    return true;
  }

  function finish() {
    activeWork.current = undefined;
    setWorking(undefined);
  }

  function setField<K extends keyof PortfolioContent>(key: K, value: PortfolioContent[K] | ((previous: PortfolioContent[K]) => PortfolioContent[K])) {
    setDraft((current) => {
      if (!current) return current;
      return { ...current, [key]: typeof value === "function" ? value(current[key]) : value };
    });
    setSaveError("");
    setReview(false);
  }

  function setTheme(theme: PresentationSettings["theme"]) {
    setField("presentation", (previous) => ({ ...(previous ?? defaultPresentation), theme }));
    setPreviewMode("");
  }

  const save = useCallback(async () => {
    if (!draft || !owner || !session || !dirty || activeWork.current) return;
    const parsed = contentSchema.safeParse(prepareDraft(draft));
    if (!parsed.success) {
      setSaveError(issueText(parsed.error.issues[0]));
      return;
    }
    if (!start("save")) return;
    setSaveError("");
    try {
      const result = await api<DraftResult>("owner/draft", {
        method: "PATCH",
        csrf: session.csrfToken,
        json: { content: parsed.data, expectedRevision: owner.draftRevision },
      });
      setOwner((current) => current && { ...current, ...result });
      setSavedDraft(draft);
    } catch (failure) {
      setSaveError(errorText(failure));
    } finally {
      finish();
    }
  }, [dirty, draft, owner, session]);

  useEffect(() => {
    if (!dirty || working || saveError || freshKey) return;
    const timer = window.setTimeout(() => void save(), 1400);
    return () => window.clearTimeout(timer);
  }, [dirty, freshKey, save, saveError, working]);

  const reload = async () => {
    if (dirty && !window.confirm("Discard local edits and load the latest saved draft?")) return;
    if (!start("save")) return;
    await load();
    finish();
  };

  async function updateVisibility(isPublishing: boolean) {
    if (!owner || !session || (isPublishing && dirty)) return;
    if (!start(isPublishing ? "publish" : "private")) return;
    try {
      const result = await api<VisibilityResult>(isPublishing ? "owner/publish" : "owner/make-private", {
        method: "POST",
        csrf: session.csrfToken,
        json: isPublishing
          ? { expectedVersion: owner.stateVersion, expectedRevision: owner.draftRevision }
          : { expectedVersion: owner.stateVersion },
      });
      setOwner((current) => current && { ...current, ...result });
      setReview(false);
      setFeedback(isPublishing ? "Your portfolio is published." : "Your portfolio is private.");
    } catch (failure) {
      setActionError(errorText(failure));
    } finally {
      finish();
    }
  }

  async function upload(file: File, kind: AssetKind = "image") {
    if (!session || !start("upload")) return undefined;
    try {
      const body = await compressImage(file, kind);
      const asset = await api<OwnerAsset>(kind === "logo" ? "owner/assets?kind=logo" : "owner/assets", {
        method: "POST", csrf: session.csrfToken, body,
      });
      setOwner((current) => current && { ...current, assets: [...current.assets, asset] });
      setFeedback(kind === "logo" ? "Company logo uploaded." : "Image uploaded.");
      return asset;
    } catch (failure) {
      setActionError(errorText(failure));
    } finally {
      finish();
    }
    return undefined;
  }

  async function deleteImage(id: string) {
    if (!session || !start("delete-image")) return;
    try {
      await api("owner/assets/" + id, { method: "DELETE", csrf: session.csrfToken });
      setOwner((current) => current && { ...current, assets: current.assets.filter((asset) => asset.id !== id) });
      if (draft) dispatchHistory({type:"reset",value:draft});
      setFeedback("Image deleted. Undo history cleared to avoid restoring deleted media.");
    } catch (failure) {
      setActionError(errorText(failure));
    } finally {
      finish();
    }
  }

  async function uploadResume(file: File) {
    if (!session || !start("upload-resume")) return;
    try {
      if (file.size > maximumResumeBytes) throw new Error("Choose a PDF up to 1 MiB.");
      const { id } = await api<{ id: string }>("owner/resume", {
        method: "POST", csrf: session.csrfToken, body: file.slice(0, file.size, "application/pdf"),
      });
      setField("resumePdf", { id, share: false });
      setFeedback("Résumé PDF uploaded to your draft.");
    } catch (failure) {
      setActionError(errorText(failure));
    } finally {
      finish();
    }
  }

  async function ownership(action: OwnershipAction, confirmSlug?: string) {
    if (!session || activeWork.current) return;
    const confirmation = {
      delete: "Permanently delete the portfolio and all its content?",
      "rotate-key": "Rotate the key and revoke previous sessions? Save your new key when it appears.",
      "sign-out": dirty ? "Sign out and discard unsaved changes?" : "",
      "sign-out-all": dirty ? "Sign out all devices and discard unsaved changes here?" : "Sign out all devices?",
    }[action];
    if ((confirmation && !window.confirm(confirmation)) || !start("ownership")) return;
    try {
      if (action === "rotate-key") {
        const rotated = await api<{ recoveryKey: string; csrfToken: string }>("owner/rotate-key", { method: "POST", csrf: session.csrfToken, json: {} });
        setSession({ ...session, csrfToken: rotated.csrfToken });
        setFreshKey(rotated.recoveryKey);
      } else {
        await api(action === "delete" ? "owner/portfolio" : "owner/" + action, {
          method: action === "delete" ? "DELETE" : "POST",
          csrf: session.csrfToken,
          json: action === "delete" ? { confirmSlug } : {},
        });
        leaving.current = true;
        window.location.assign(action === "delete" ? "/" : "/recover");
      }
    } catch (failure) {
      setActionError(errorText(failure));
    } finally {
      finish();
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setFeedback("Portfolio URL copied.");
    } catch {
      setActionError("Clipboard unavailable. Select the public URL to copy it.");
    }
  }

  function showSection(next: EditorSection) {
    setSection(next);
    setPreview(false);
    setFullPreview(false);
    window.requestAnimationFrame(() => editorHeading.current?.focus());
  }

  function showPreview() {
    setFullPreview(false);
    setPreview((visible) => !visible);
    window.requestAnimationFrame(() => (preview ? editorHeading : previewHeading).current?.focus());
  }

  const toolbar = (
    <header className="fv-studio-header">
      <div className="fv-studio-brand"><a className="fv-wordmark" href="/"><Icon name="star" /> FolioVerse</a><span>Studio</span></div>
      {owner && (
        <>
          <label className="fv-studio-url">
            <span>Public URL</span>
            <input type="url" readOnly value={publicUrl} onFocus={(event) => event.target.select()} />
          </label>
          <button className="fv-button fv-copy-url" type="button" onClick={() => void copyUrl()}>Copy URL</button>
        </>
      )}
      <a className="fv-header-link" href="/demo">View demo <Icon name="arrow" /></a>
    </header>
  );

  if (freshKey && owner) {
    return (
      <div className="fv-studio">
        <main className="fv-studio-message fv-access-panel" id="main-content">
          <RecoveryKey value={freshKey} slug={owner.slug} action="Return to Studio" onDone={() => {
            setFreshKey(undefined);
            setFeedback("Recovery key rotated.");
          }} />
        </main>
      </div>
    );
  }

  if (!owner || !draft || !session) {
    return (
      <div className="fv-studio">
        {toolbar}
        <main className="fv-studio-message" id="main-content">
          {initialStatus === "signed-out" ? (
            <>
              <h1>Open your Studio.</h1>
              <p>Your Studio opens when you create a portfolio or recover an existing one.</p>
              <div className="fv-actions">
                <a className="fv-button fv-primary" href="/create">Create a portfolio <Icon name="arrow" /></a>
                <a className="fv-button" href="/recover">Recover a portfolio</a>
              </div>
            </>
          ) : initialStatus === "error" ? (
            <>
              <h1>Studio couldn’t load.</h1>
              <p className="fv-error" role="alert">{actionError}</p>
              <button className="fv-button" type="button" onClick={() => {
                setInitialStatus("loading");
                void load(undefined, true);
              }}>Try again</button>
            </>
          ) : <p role="status">Opening Studio…</p>}
        </main>
      </div>
    );
  }

  const guides: Record<EditorSection, string> = { identity: "Start with your name, role, short introduction and portrait.", resume: "Optional: upload a PDF résumé or use the generated version. Choose whether visitors may download it.", projects: "Add one project at a time. A title is enough to start; links, images and case-study details can come later.", experience: "Add employment, internships or freelance work, with dates and your contributions.", about: "Describe your skills, education and certifications. Include only real credentials.", social: "Add public LinkedIn, GitHub or other professional links.", contact: "Choose which contact information visitors can see.", layout: "Choose a theme, preview it, and arrange or hide sections.", assets: "Manage uploaded images. Remove only unused files.", ownership: "Keep your recovery key safe. It is how you regain editing access." };
  const stepIndex = editorSections.findIndex(([key]) => key === section);
  const selectedSection = editorSections.find(([key]) => key === section)?.[1];
  const unpublishedChanges = owner.draftRevision !== owner.publishedRevision;
  const savedStatus = owner.visibility === "public" && unpublishedChanges
    ? "Draft saved. Publish changes to update your public portfolio."
    : "Saved";
  const saveStatus = working === "save" ? "Saving…" : saveError ? "Save failed" : dirty ? "Unsaved changes" : savedStatus;
  const canPublish = owner.visibility !== "public" || unpublishedChanges;
  const comparedTheme = previewMode && previewMode !== "recruiter" ? previewMode : undefined;

  return (
    <div className="fv-studio">
      {toolbar}
      <main className="fv-studio-main" id="main-content">
        <div className="fv-studio-title">
          <div><p className="fv-eyebrow">Portfolio Studio</p><h1>{draft.identity.name || "Your portfolio"}</h1></div>
          <div className="fv-actions fv-studio-actions">
            <button className="fv-button" type="button" disabled={!history.past.length||Boolean(working)} onClick={()=>stepHistory("undo")}>Undo</button><button className="fv-button" type="button" disabled={!history.future.length||Boolean(working)} onClick={()=>stepHistory("redo")}>Redo</button>
            <button className="fv-button fv-preview-toggle" type="button" aria-pressed={preview} onClick={showPreview}>{preview ? "Edit portfolio" : "Preview"}</button>
            <button className="fv-button" type="button" disabled={Boolean(!dirty || working)} onClick={() => void save()}>Save draft</button>
            <button className="fv-button fv-primary" type="button" disabled={Boolean(dirty || working || !canPublish)} onClick={() => setReview(true)}>Review & publish <Icon name="arrow" /></button>
          </div>
        </div>
        <div className="fv-studio-status">
          <p className={`fv-visibility fv-visibility-${owner.visibility}`}><span aria-hidden="true"></span>{owner.visibility === "public" ? "Published" : "Private"}</p>
          <p role="status">{saveStatus}{working === "upload" ? " · Processing image…" : working === "upload-resume" ? " · Uploading résumé…" : ""}</p>
          {owner.visibility === "public" && (
            <>
              <a className="fv-header-link" href={`/u/${owner.slug}`} target="_blank" rel="noopener noreferrer">View public portfolio <Icon name="arrow" /></a>
              <button className="fv-text-button" type="button" disabled={Boolean(working)} onClick={() => void updateVisibility(false)}>Make private</button>
            </>
          )}
        </div>
        {owner.visibility === "public" && <p className="fv-privacy-note">Making it private blocks future visits. Copies others already saved stay with them.</p>}
        {(saveError || actionError || feedback) && <div className="fv-studio-feedback">
          {saveError && <div className="fv-inline-message"><p className="fv-error" role="alert">{saveError}</p><button className="fv-text-button" type="button" disabled={Boolean(working)} onClick={() => void save()}>Retry save</button></div>}
          {actionError && <p className="fv-error" role="alert">{actionError}</p>}
          {(saveError || actionError) && <button className="fv-text-button" type="button" disabled={Boolean(working)} onClick={() => void reload()}>Load latest saved version</button>}
          {feedback && <p className="fv-feedback" role="status">{feedback}</p>}
        </div>}
        {review && <PublishReview draft={draft} student={student} busy={Boolean(dirty || working || !canPublish)} onCancel={() => setReview(false)} onConfirm={() => void updateVisibility(true)} />}
        <Completion draft={draft} student={student} onStudent={setStudent} onSection={showSection} />
        <div className="fv-builder-guide"><strong>Build your portfolio</strong><span>Edit sections in any order → preview → publish. Drafts save automatically; publishing makes changes public.</span></div>
        <div className={`fv-studio-body${preview ? " fv-studio-show-preview" : ""}${fullPreview?" fv-studio-full-preview":""}`}>
          <nav className="fv-studio-sections" aria-label="Edit portfolio">
            <ul>
              {editorSections.map(([key, label]) => (
                <li key={key}>
                  <button type="button" aria-current={key === section ? "true" : undefined} onClick={() => showSection(key)}>
                    <span>{label}</span><Icon name="arrow" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="fv-studio-switch"><a href="/create">Create another portfolio</a><a href="/recover">Switch with a recovery key</a></div>
          </nav>
          <section className="fv-studio-editor" aria-labelledby="fv-editor-heading">
            <h2 id="fv-editor-heading" tabIndex={-1} ref={editorHeading}>{selectedSection}</h2>
            <p className="fv-section-guide">{guides[section]}</p>
            {section === "layout" && <Templates theme={(draft.presentation ?? defaultPresentation).theme} onTheme={setTheme} onRecruiter={() => setPreviewMode("recruiter")} />}
            {section === "ownership" ? <Ownership portfolio={owner} busy={Boolean(working)} onAction={(action, slug) => void ownership(action, slug)} />
              : section === "assets" ? <Assets assets={owner.assets} draft={draft} busy={Boolean(working)} onUpload={upload} onDelete={(id) => void deleteImage(id)} />
              : section === "resume" ? <><ResumeEditor file={draft.resumePdf} busy={Boolean(working)} onUpload={uploadResume} onChange={(file) => setField("resumePdf", file)} /><ResumeImport draft={draft} onApply={(v)=>{setDraft(v);setSaveError("");setReview(false);setFeedback("Reviewed résumé sections added to draft.");}} /></>
              : <ContentEditor section={section} draft={draft} setField={setField} setTheme={setTheme} updateDraft={(change) => { setDraft((current) => current ? change(current) : current); setSaveError(""); setReview(false); }} media={{ assets: owner.assets, uploading: working === "upload", busy: Boolean(working), onUpload: upload }} />}
          <div className="fv-builder-next">{stepIndex > 0 && <button type="button" className="fv-button" onClick={() => showSection(editorSections[stepIndex-1][0])}>← Previous section</button>}{stepIndex < editorSections.length-1 && <button type="button" className="fv-button fv-primary" onClick={() => showSection(editorSections[stepIndex+1][0])}>Next: {editorSections[stepIndex+1][1]} →</button>}</div>
          </section>
          <section className="fv-studio-preview" aria-labelledby="fv-preview-heading">
            <header><h2 id="fv-preview-heading" tabIndex={-1} ref={previewHeading}>Live preview</h2><a className="fv-header-link" href="/studio/preview" target="_blank" rel="noopener noreferrer">Open saved preview <Icon name="arrow" /></a></header>
            <div className="fv-preview-presentation">
              <label className="fv-field"><span>Preview presentation</span>
                <select aria-describedby="fv-preview-mode-hint" value={previewMode} onChange={(event) => setPreviewMode(event.target.value as PortfolioView | "")}>
                  <option value="">Follow portfolio theme</option>
                  {views.map(({ key, label }) => <option key={key} value={key}>{label} (preview only)</option>)}
                </select>
              </label>
              <p id="fv-preview-mode-hint" className="fv-hint">Compare views here or edit your portfolio theme under Layout.</p>
              {comparedTheme && comparedTheme !== portfolioView(draft) && (
                <button type="button" className="fv-button" onClick={() => setTheme(comparedTheme)}>Use this as my portfolio theme</button>
              )}
            </div>
            <div className="fv-device-toolbar" aria-label="Preview device">{(["desktop","tablet","mobile"] as const).map(d=><button type="button" className="fv-button" key={d} aria-pressed={device===d} onClick={()=>setDevice(d)}>{d[0].toUpperCase()+d.slice(1)}</button>)}<button type="button" className="fv-button" aria-pressed={fullPreview} onClick={()=>{setFullPreview(!fullPreview);setPreview(!fullPreview)}}>{fullPreview?"Exit expanded preview":"Expand preview"}</button></div>
            <div className="fv-preview-view" ref={previewElement} data-device={device} style={{width:device==="mobile"?390:device==="tablet"?768:"100%",maxWidth:"100%",marginInline:"auto"}}>
              <PortfolioPresentation content={ownerPreviewSnapshot(draft)} basePath={`/u/${owner.slug}`} view={draftView} preview detailLinks={false} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
