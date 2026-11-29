import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Icon } from "../portfolio/Icons";
import { normalizeSlug, slugSchema, type PresentationSettings } from "../../shared/schema";
import { api, ApiError, errorText, type OwnerSession } from "./api";
import RecoveryKey from "./RecoveryKey";
import { essentialThemes as themes, roles } from "../../shared/catalog";

interface Props {
  mode: "create" | "recover";
}

export default function AccessForm({ mode }: Props) {
  const creating = mode === "create";
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [theme,setTheme]=useState<PresentationSettings["theme"]>("classic");
  const [slug, setSlug] = useState("");
  const [customSlug, setCustomSlug] = useState(false);
  const suggestedSlug = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0,32).replace(/-+$/g, "");
  const [key, setKey] = useState("");
  const [activeProfile, setActiveProfile] = useState<string>();
  const [sessionReady, setSessionReady] = useState(false);
  const [switchConfirmed, setSwitchConfirmed] = useState(false);
  const [slugStatus, setSlugStatus] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [recovery, setRecovery] = useState<{ slug: string; recoveryKey: string }>();
  const keyAcknowledged = useRef(false);

  useEffect(() => {
    if (!recovery) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!keyAcknowledged.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [recovery]);

  useEffect(() => {
    const controller = new AbortController();
    api<OwnerSession>("owner/session", { signal: controller.signal })
      .then((session) => setActiveProfile(session.slug))
      .catch((failure) => {
        if (controller.signal.aborted || (failure instanceof ApiError && failure.status === 401)) return;
        setError(errorText(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setSessionReady(true);
      });
    return () => controller.abort();
  }, []);

  const normalSlug = normalizeSlug(slug);
  useEffect(() => {
    setSlugStatus("");
    if (!creating || !slugSchema.safeParse(normalSlug).success) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<{ available: boolean }>("slug-availability?slug=" + encodeURIComponent(normalSlug), {
        signal: controller.signal,
      }).then(({ available }) => {
        setSlugStatus(available ? "Available" : "Unavailable");
      }).catch(() => undefined);
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [creating, normalSlug]);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (working || (activeProfile && !switchConfirmed)) return;
    setError("");
    if (creating && !slugSchema.safeParse(normalSlug).success) {
      setError("Choose an available URL with This becomes your unique public address. You can customize it now. Use 3–32 letters, numbers and single hyphens.");
      return;
    }
    setWorking(true);
    try {
      if (creating) {
        const result = await api<{ slug: string; recoveryKey: string }>("portfolios", {
          method: "POST",
          json: { name: name.trim(), role: role.trim(), slug: normalSlug, theme, switchConfirmed },
        });
        setRecovery(result);
      } else {
        await api("owner/recover", {
          method: "POST",
          json: { recoveryKey: key.trim(), switchConfirmed },
        });
        setKey("");
        window.location.assign("/studio");
      }
    } catch (failure) {
      setError(errorText(failure));
      if (failure instanceof ApiError && failure.status === 409 && !activeProfile) {
        await api<OwnerSession>("owner/session")
          .then((session) => setActiveProfile(session.slug))
          .catch(() => undefined);
      }
    } finally {
      setWorking(false);
    }
  };

  if (recovery) {
    return (
      <RecoveryKey
        value={recovery.recoveryKey}
        slug={recovery.slug}
        onDone={() => {
          keyAcknowledged.current = true;
          setRecovery(undefined);
          window.location.assign("/studio");
        }}
      />
    );
  }

  return (
    <>
      <p className="fv-eyebrow">{creating ? "Your portfolio starts here" : "Owner access"}</p>
      <h1>{creating ? "Make it yours." : "Return to Studio."}</h1>
      <p>
        {creating
          ? "Choose how your name appears and reserve your public link. You can edit the details in Studio before publishing."
          : "Enter the recovery key you saved when you created your portfolio."}
      </p>
      {creating && <ol className="fv-onboard-steps"><li><strong>1. Basics</strong><span>Name, role and URL</span></li><li><strong>2. Build</strong><span>Add your work in Studio</span></li><li><strong>3. Share</strong><span>Preview and publish</span></li></ol>}
      <form className="fv-access-form" method="post" onSubmit={submit}>
        <fieldset className="fv-access-fields" disabled={!sessionReady || working} aria-label={creating ? "Portfolio details" : "Recovery details"}>
          {creating ? (
            <>
              <label className="fv-field"><span>Display name</span>
                <input value={name} onChange={(event) => { setName(event.target.value); if (!customSlug) setSlug(suggestedSlug(event.target.value)); }} name="name" autoComplete="name" placeholder="Your name" maxLength={80} required />
              </label>
              <label className="fv-field"><span>Professional role</span>
                <input value={role} onChange={(event) => setRole(event.target.value)} name="role" list="fv-create-roles" autoComplete="organization-title" placeholder="e.g. Data analyst, student, developer" maxLength={100} required />
              </label>
              <datalist id="fv-create-roles">{roles.map(r=><option key={r} value={r}/>)}</datalist>
              <fieldset className="fv-template-picker"><legend>Choose your portfolio template</legend><div className="fv-template-grid">{themes.map(t=><button type="button" key={t.key} className="fv-template-card" aria-pressed={theme===t.key} onClick={()=>setTheme(t.key)}><span aria-hidden="true" className={"fv-template-art fv-template-"+t.key}><i/><i/><i/></span><strong>{t.label}</strong><small>{t.audience}</small><small>{theme===t.key?"Selected":"Choose template"}</small></button>)}</div><p className="fv-hint">You can switch templates later in Studio.</p></fieldset>
              <div className="fv-field"><label htmlFor="fv-portfolio-slug">Portfolio URL</label>
                <span className="fv-url-field"><span aria-hidden="true">/u/</span>
                  <input value={slug} onChange={(event) => { setCustomSlug(true); setSlug(event.target.value); }} onBlur={() => setSlug(normalSlug)} id="fv-portfolio-slug" name="slug" placeholder="your-name" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={32} required aria-describedby="fv-slug-note" />
                </span>
                <span className="fv-hint" id="fv-slug-note">3–32 characters. Use letters, numbers, and single hyphens. <span role="status">{slugStatus}</span></span>
              </div>
            </>
          ) : (
            <label className="fv-field"><span>Recovery key</span>
              <input value={key} onChange={(event) => setKey(event.target.value)} name="recoveryKey" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={240} required />
            </label>
          )}
          {activeProfile && (
            <div className="fv-notice">
              <p>You’re currently editing <strong>{activeProfile}</strong>. Continuing switches the active profile in this browser.</p>
              <label className="fv-check">
                <input type="checkbox" checked={switchConfirmed} onChange={(event) => setSwitchConfirmed(event.target.checked)} />
                <span>I saved the current portfolio’s recovery key. Switch profiles.</span>
              </label>
            </div>
          )}
          {error && <p className="fv-error" role="alert">{error}</p>}
          <button type="submit" className="fv-button fv-primary" disabled={Boolean((activeProfile && !switchConfirmed) || (creating && slugStatus === "Unavailable"))}>
            {working ? "Please wait…" : creating ? "Create private portfolio" : "Recover portfolio"} <Icon name="arrow" />
          </button>
        </fieldset>
      </form>
      <p className="fv-access-bottom">{creating ? <>Already have a portfolio? <a href="/recover">Recover it</a></> : <>Need a portfolio? <a href="/create">Make one</a></>}</p>
    </>
  );
}
