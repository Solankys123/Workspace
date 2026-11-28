import type { PortfolioContent } from "../shared/schema";
import { db } from "./db";
import { getSession, hasSession, type OwnerSession } from "./owner";

export interface PortfolioRow {
  id: string;
  slug: string;
  visibility: "private" | "public";
  draft_json: string;
  draft_revision: number;
  published_revision: number | null;
  state_version: number;
}

export function readOwnerRecord(owner: OwnerSession) {
  return db.prepare(`
    SELECT p.id, p.slug, p.visibility, p.draft_json, p.draft_revision, p.published_revision, p.state_version
    FROM portfolios AS p WHERE p.id = ? AND ${hasSession("p.id")}
  `).bind(owner.portfolioId, owner.digest, Date.now()).first<PortfolioRow>();
}

export async function getOwnerPreview(request: Request): Promise<{ slug: string; content: PortfolioContent } | null> {
  const session = await getSession(request);
  const row = session ? await readOwnerRecord(session) : null;
  return row ? { slug: row.slug, content: JSON.parse(row.draft_json) } : null;
}

export async function getPublicPortfolio(slug: string): Promise<PortfolioContent | null> {
  const published = await db.prepare("SELECT published_json FROM portfolios WHERE slug = ? AND visibility = 'public'")
    .bind(slug).first<string>("published_json");
  return published === null ? null : JSON.parse(published);
}
