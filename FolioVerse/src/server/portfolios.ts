import { assetReferences, contentSchema, emptyPortfolio, publicSnapshot, defaultPresentation, type PresentationSettings, type PortfolioContent } from "../shared/schema";
import { mediaLimits } from "../shared/media";
import { db } from "./db";
import { ApiError } from "./http";
import {
  confirmSwitch, digest, getSession, hasSession, newRecoveryCredential, newSessionCredential, ownerCookie,
  recoveryOwnerId, type OwnerSession,
} from "./owner";
import { readOwnerRecord, type PortfolioRow } from "./read";

const conflict = () => new ApiError(409, "This portfolio changed in another request. Reload the saved version before trying again.");

function changes(row: { meta: { changes: number } }) {
  return row.meta.changes > 0;
}

function state(row: PortfolioRow) {
  return {
    draftRevision: row.draft_revision,
    publishedRevision: row.published_revision,
    stateVersion: row.state_version,
    visibility: row.visibility,
  };
}

function retireReplacedSession(previous: OwnerSession | null, nextDigest: string) {
  return db.prepare(`
    DELETE FROM owner_sessions WHERE token_digest = ?
    AND EXISTS (SELECT 1 FROM owner_sessions WHERE token_digest = ?)
  `).bind(previous?.digest ?? "", nextDigest);
}

export async function createPortfolio(request: Request, input: {
  name: string;
  role: string;
  slug: string;
  theme?: PresentationSettings['theme'];
  switchConfirmed?: boolean;
}) {
  const previous = await getSession(request);
  confirmSwitch(previous, input.switchConfirmed);
  const portfolioId = crypto.randomUUID();
  const [{ recoveryKey, recoveryDigest }, session] = await Promise.all([
    newRecoveryCredential(portfolioId), newSessionCredential(),
  ]);
  const now = Date.now();
  const [inserted] = await db.batch([
    db.prepare(`
      INSERT INTO portfolios(id, slug, draft_json, created_at, updated_at)
      SELECT ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM portfolios) < 100
      ON CONFLICT(slug) DO NOTHING
    `).bind(portfolioId, input.slug, JSON.stringify({ ...emptyPortfolio(input.name, input.role), ...(input.theme ? { presentation: { ...defaultPresentation, theme: input.theme } } : {}) }), now, now),
    db.prepare(`
      INSERT INTO owner_credentials(portfolio_id, recovery_digest)
      SELECT id, ? FROM portfolios WHERE id = ?
    `).bind(recoveryDigest, portfolioId),
    db.prepare(`
      INSERT INTO owner_sessions(token_digest, portfolio_id, generation, expires_at)
      SELECT ?, portfolio_id, generation, ? FROM owner_credentials WHERE portfolio_id = ?
    `).bind(session.tokenDigest, session.expires, portfolioId),
    retireReplacedSession(previous, session.tokenDigest),
  ]);

  if (!changes(inserted)) {
    if (!(await slugAvailable(input.slug))) throw new ApiError(409, "That public URL is unavailable.");
    throw new ApiError(409, "This FolioVerse pilot has reached capacity. Please try again another time.");
  }
  return { body: { slug: input.slug, recoveryKey }, cookie: ownerCookie(request, session.token) };
}

export async function slugAvailable(slug: string) {
  const taken = await db.prepare("SELECT 1 FROM portfolios WHERE slug = ?").bind(slug).first();
  return !taken;
}

export async function restoreOwnership(request: Request, input: { recoveryKey: string; switchConfirmed?: boolean }) {
  const portfolioId = recoveryOwnerId(input.recoveryKey);
  const invalidKey = () => new ApiError(401, "That recovery key could not restore a portfolio.");
  if (!portfolioId) throw invalidKey();
  const [previous, recoveryDigest, session] = await Promise.all([
    getSession(request), digest(input.recoveryKey), newSessionCredential(),
  ]);
  const target = await db.prepare(`
    SELECT p.slug FROM portfolios AS p JOIN owner_credentials AS c ON c.portfolio_id = p.id
    WHERE p.id = ? AND c.recovery_digest = ?
  `).bind(portfolioId, recoveryDigest).first<string>("slug");
  if (!target) throw invalidKey();
  confirmSwitch(previous, input.switchConfirmed, portfolioId);
  const [inserted] = await db.batch([
    db.prepare(`
      INSERT INTO owner_sessions(token_digest, portfolio_id, generation, expires_at)
      SELECT ?, portfolio_id, generation, ? FROM owner_credentials
      WHERE portfolio_id = ? AND recovery_digest = ?
    `).bind(session.tokenDigest, session.expires, portfolioId, recoveryDigest),
    retireReplacedSession(previous, session.tokenDigest),
    db.prepare("DELETE FROM owner_sessions WHERE portfolio_id = ? AND expires_at <= ?").bind(portfolioId, Date.now()),
  ]);
  if (!changes(inserted)) throw invalidKey();
  return { body: { slug: target }, cookie: ownerCookie(request, session.token) };
}

export async function rotateRecoveryKey(request: Request, owner: OwnerSession) {
  const [{ recoveryKey, recoveryDigest }, replacement] = await Promise.all([
    newRecoveryCredential(owner.portfolioId), newSessionCredential(),
  ]);
  const now = Date.now();
  const [rotated] = await db.batch([
    db.prepare(`
      UPDATE owner_credentials SET generation = generation + 1, recovery_digest = ?
      WHERE portfolio_id = ? AND ${hasSession("owner_credentials.portfolio_id")}
    `).bind(recoveryDigest, owner.portfolioId, owner.digest, now),
    db.prepare(`
      DELETE FROM owner_sessions WHERE portfolio_id IN (
        SELECT portfolio_id FROM owner_credentials WHERE portfolio_id = ? AND recovery_digest = ?
      )
    `).bind(owner.portfolioId, recoveryDigest),
    db.prepare(`
      INSERT INTO owner_sessions(token_digest, portfolio_id, generation, expires_at)
      SELECT ?, portfolio_id, generation, ? FROM owner_credentials
      WHERE portfolio_id = ? AND recovery_digest = ?
    `).bind(replacement.tokenDigest, replacement.expires, owner.portfolioId, recoveryDigest),
  ]);
  if (!changes(rotated)) throw new ApiError(401, "Restore ownership to continue.");
  return {
    body: { recoveryKey, csrfToken: replacement.csrfToken },
    cookie: ownerCookie(request, replacement.token),
  };
}

export async function signOut(request: Request, owner: OwnerSession, all: boolean) {
  if (all) {
    await db.prepare(`
      WITH authorized AS MATERIALIZED (
        SELECT portfolio_id FROM owner_credentials WHERE portfolio_id = ? AND ${hasSession("owner_credentials.portfolio_id")}
      )
      DELETE FROM owner_sessions WHERE portfolio_id IN (SELECT portfolio_id FROM authorized)
    `).bind(owner.portfolioId, owner.digest, Date.now()).run();
  } else {
    await db.prepare("DELETE FROM owner_sessions WHERE token_digest = ?").bind(owner.digest).run();
  }
  return ownerCookie(request);
}

export async function getOwnerPortfolio(owner: OwnerSession) {
  const [records, assets] = await db.batch([
    db.prepare(`
      SELECT p.id, p.slug, p.visibility, p.draft_json, p.draft_revision, p.published_revision, p.state_version
      FROM portfolios AS p WHERE p.id = ? AND ${hasSession("p.id")}
    `).bind(owner.portfolioId, owner.digest, Date.now()),
    db.prepare(`
      SELECT id, kind, width, height, byte_count AS bytes FROM assets AS a
      WHERE a.portfolio_id = ? AND ${hasSession("a.portfolio_id")} ORDER BY rowid
    `).bind(owner.portfolioId, owner.digest, Date.now()),
  ]);
  const record = records.results[0] as unknown as PortfolioRow | undefined;
  if (!record) throw new ApiError(401, "Restore ownership to continue.");
  return { slug: record.slug, content: JSON.parse(record.draft_json) as PortfolioContent, ...state(record), assets: assets.results };
}

function manifest(content: PortfolioContent) {
  const references = assetReferences(content);
  if (references.filter(({ kind }) => kind === "image").length >= mediaLimits.image.count) {
    throw new ApiError(422, `Use up to ${mediaLimits.image.count - 1} images in your portfolio to keep a slot for replacements.`);
  }
  return {
    ids: JSON.stringify(references.map(({ id }) => id)),
    references: JSON.stringify(references),
  };
}

// Slot and byte headroom allow replacing a full-sized image while the old snapshot is still live.
const validManifest = `
  (SELECT COUNT(a.id) = COUNT(*)
      AND COALESCE(SUM(CASE WHEN a.kind = 'image' THEN a.byte_count END), 0) <= ${mediaLimits.image.totalBytes - mediaLimits.image.bytes}
   FROM json_each(?) AS ref LEFT JOIN assets AS a
     ON a.id = json_extract(ref.value, '$.id') AND a.kind = json_extract(ref.value, '$.kind')
     AND a.portfolio_id = portfolios.id)
`;
const validResume = `(? IS NULL OR EXISTS (
  SELECT 1 FROM resume_pdfs WHERE id = ? AND portfolio_id = portfolios.id
))`;

export async function updateDraft(owner: OwnerSession, proposed: unknown, expectedRevision: number) {
  const parsed = contentSchema.safeParse(proposed);
  if (!parsed.success) throw new ApiError(422, "Review the highlighted portfolio fields.", parsed.error.issues);
  const content = parsed.data;
  const serialized = JSON.stringify(content);
  const storedManifest = manifest(content);
  const resumeId = content.resumePdf?.id ?? null;
  const now = Date.now();
  const row = await db.prepare(`
    UPDATE portfolios
    SET draft_json = ?, draft_assets = ?, draft_revision = draft_revision + 1, state_version = state_version + 1, updated_at = ?
    WHERE portfolios.id = ? AND draft_revision = ? AND ${hasSession("portfolios.id")} AND ${validManifest} AND ${validResume}
    RETURNING draft_revision AS draftRevision, state_version AS stateVersion
  `).bind(serialized, storedManifest.ids, now, owner.portfolioId, expectedRevision, owner.digest, now, storedManifest.references, resumeId, resumeId)
    .first<{ draftRevision: number; stateVersion: number }>();
  if (row) return row;
  const current = await readOwnerRecord(owner);
  if (!current) throw new ApiError(401, "Restore ownership to continue.");
  if (current.draft_revision !== expectedRevision) throw conflict();
  throw new ApiError(422, "Check that all images, company logos, and the résumé PDF are available and within their upload limits.");
}

export async function publishDraft(owner: OwnerSession, expectedRevision: number, expectedVersion: number) {
  const record = await readOwnerRecord(owner);
  if (!record) throw new ApiError(401, "Restore ownership to continue.");
  if (record.draft_revision !== expectedRevision || record.state_version !== expectedVersion) throw conflict();
  const draft = contentSchema.safeParse(JSON.parse(record.draft_json));
  if (!draft.success) throw new ApiError(422, "Fix the saved portfolio fields before publishing.", draft.error.issues);
  const snapshot = publicSnapshot(draft.data);
  const serialized = JSON.stringify(snapshot);
  const publishedManifest = manifest(snapshot);
  const resumeId = snapshot.resumePdf?.id ?? null;
  const now = Date.now();
  const row = await db.prepare(`
    UPDATE portfolios
    SET visibility = 'public', published_json = ?, published_assets = ?, published_revision = draft_revision,
      state_version = state_version + 1, updated_at = ?
    WHERE portfolios.id = ? AND draft_revision = ? AND state_version = ?
      AND ${hasSession("portfolios.id")} AND ${validManifest} AND ${validResume}
    RETURNING state_version AS stateVersion, published_revision AS publishedRevision, visibility
  `).bind(serialized, publishedManifest.ids, now, owner.portfolioId, expectedRevision, expectedVersion, owner.digest, now, publishedManifest.references, resumeId, resumeId)
    .first<{ stateVersion: number; publishedRevision: number; visibility: "public" }>();
  if (row) return row;
  if (!(await readOwnerRecord(owner))) throw new ApiError(401, "Restore ownership to continue.");
  throw conflict();
}

export async function makePrivate(owner: OwnerSession, expectedVersion: number) {
  const now = Date.now();
  const row = await db.prepare(`
    UPDATE portfolios SET visibility = 'private', state_version = state_version + 1, updated_at = ?
    WHERE portfolios.id = ? AND state_version = ? AND ${hasSession("portfolios.id")}
    RETURNING state_version AS stateVersion, published_revision AS publishedRevision, visibility
  `).bind(now, owner.portfolioId, expectedVersion, owner.digest, now)
    .first<{ stateVersion: number; publishedRevision: number | null; visibility: "private" }>();
  if (row) return row;
  if (!(await readOwnerRecord(owner))) throw new ApiError(401, "Restore ownership to continue.");
  throw conflict();
}

export async function deletePortfolio(request: Request, owner: OwnerSession, confirmation: string) {
  if (confirmation !== owner.slug) throw new ApiError(422, "Type the current portfolio slug to confirm deletion.");
  const result = await db.prepare(`
    DELETE FROM portfolios WHERE portfolios.id = ? AND ${hasSession("portfolios.id")}
  `).bind(owner.portfolioId, owner.digest, Date.now()).run();
  if (!changes(result)) throw new ApiError(401, "Restore ownership to continue.");
  return ownerCookie(request);
}
