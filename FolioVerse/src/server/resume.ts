import { maximumResumeBytes } from "../shared/resume";
import { db } from "./db";
import { ApiError, privateHeaders, readBody, unavailable } from "./http";
import { getSession, hasSession, type OwnerSession } from "./owner";

export async function uploadResume(request: Request, owner: OwnerSession) {
  const bytes = await readBody(request, "application/pdf", maximumResumeBytes);
  const decoder = new TextDecoder();
  if (!/^%PDF-\d\.\d(?:\r|\n)/.test(decoder.decode(bytes.subarray(0, 12))) ||
      !/%%EOF[\x00\t\n\f\r ]*$/.test(decoder.decode(bytes.subarray(-1024)))) {
    throw new ApiError(422, "Choose a valid PDF résumé.");
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  // Keep only the saved draft, published copy, and one staged upload per owner.
  const [, insert] = await db.batch([
    db.prepare(`
      DELETE FROM resume_pdfs WHERE portfolio_id = ?
      AND EXISTS (
        SELECT 1 FROM portfolios AS p WHERE p.id = resume_pdfs.portfolio_id AND ${hasSession("p.id")}
          AND resume_pdfs.id IS NOT json_extract(p.draft_json, '$.resumePdf.id')
          AND resume_pdfs.id IS NOT json_extract(p.published_json, '$.resumePdf.id')
      )
    `).bind(owner.portfolioId, owner.digest, now),
    db.prepare(`
      INSERT INTO resume_pdfs(id, portfolio_id, byte_count, body)
      SELECT ?, p.id, ?, ? FROM portfolios AS p WHERE p.id = ? AND ${hasSession("p.id")}
    `).bind(id, bytes.length, bytes.buffer, owner.portfolioId, owner.digest, now),
  ]);
  if (!insert.meta.changes) throw new ApiError(401, "Restore ownership to continue.");
  return { id };
}

export async function serveResume(request: Request, id = "") {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return unavailable();
  const owner = await getSession(request);
  const body = request.method === "HEAD" ? "NULL AS body" : "r.body";
  const document = await db.prepare(`
    SELECT r.byte_count, ${body} FROM resume_pdfs AS r JOIN portfolios AS p ON p.id = r.portfolio_id
    WHERE r.id = ? AND (
      (p.id = ? AND ${hasSession("p.id")})
      OR (p.visibility = 'public' AND json_extract(p.published_json, '$.resumePdf.id') = r.id
          AND json_extract(p.published_json, '$.resumePdf.share') = 1)
    )
  `).bind(id, owner?.portfolioId ?? "", owner?.digest ?? "", Date.now())
    .first<{ byte_count: number; body: number[] | ArrayBuffer | null }>();
  if (!document) return unavailable();
  const bytes = Array.isArray(document.body) ? Uint8Array.from(document.body) : document.body;
  return new Response(bytes, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="portfolio-resume.pdf"',
      "Content-Length": String(document.byte_count),
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}
