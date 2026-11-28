import { db } from "./db";
import { ApiError, privateHeaders, readBody, unavailable } from "./http";
import { getSession, hasSession, type OwnerSession } from "./owner";
import { readOwnerRecord } from "./read";
import { maximumImageBytes, maximumImages, maximumProfileImageBytes } from "./portfolios";
import { inspectWebp } from "./webp";

interface AssetMetadata {
  id: string;
  width: number;
  height: number;
  bytes: number;
}

interface AssetRow extends AssetMetadata {
  body: number[] | ArrayBuffer;
  mime: "image/webp";
}

interface AssetStore {
  add(owner: OwnerSession, bytes: Uint8Array<ArrayBuffer>, size: Pick<AssetMetadata, "width" | "height">): Promise<AssetMetadata>;
  remove(owner: OwnerSession, id: string): Promise<void>;
  read(id: string, owner: OwnerSession | null): Promise<AssetRow | null>;
}

const assetStore: AssetStore = {
  async add(owner, bytes, { width, height }) {
    const id = crypto.randomUUID();
    const result = await db.prepare(`
      INSERT INTO assets(id, portfolio_id, mime, byte_count, width, height, body)
      SELECT ?, p.id, 'image/webp', ?, ?, ?, ? FROM portfolios AS p
      WHERE p.id = ? AND ${hasSession("p.id")}
        AND (SELECT count(*) FROM assets WHERE portfolio_id = p.id) < ?
        AND (SELECT COALESCE(sum(byte_count), 0) FROM assets WHERE portfolio_id = p.id) + ? <= ?
    `).bind(id, bytes.byteLength, width, height, bytes.buffer, owner.portfolioId, owner.digest, Date.now(),
      maximumImages, bytes.byteLength, maximumProfileImageBytes).run();
    if (!result.meta.changes) {
      if (!(await readOwnerRecord(owner))) throw new ApiError(401, "Restore ownership to continue.");
      throw new ApiError(409, "This portfolio is out of image storage. Remove an unused upload and try again.");
    }
    return { id, width, height, bytes: bytes.byteLength };
  },

  async remove(owner, id) {
    const result = await db.prepare(`
      DELETE FROM assets WHERE id = ? AND portfolio_id = ? AND ${hasSession("assets.portfolio_id")}
        AND NOT EXISTS (
          SELECT 1 FROM portfolios AS p WHERE p.id = assets.portfolio_id
            AND (EXISTS (SELECT 1 FROM json_each(p.draft_assets) WHERE value = assets.id)
              OR EXISTS (SELECT 1 FROM json_each(p.published_assets) WHERE value = assets.id))
        )
    `).bind(id, owner.portfolioId, owner.digest, Date.now()).run();
    if (result.meta.changes) return;
    const owned = await db.prepare(`
      SELECT 1 FROM assets WHERE id = ? AND portfolio_id = ? AND ${hasSession("assets.portfolio_id")}
    `).bind(id, owner.portfolioId, owner.digest, Date.now()).first();
    if (!owned) throw new ApiError(404, "Image unavailable.");
    throw new ApiError(409, "This image still belongs to the saved draft or the published version.");
  },

  read(id, owner) {
    return db.prepare(`
      SELECT a.id, a.width, a.height, a.byte_count AS bytes, a.mime, a.body FROM assets AS a
      JOIN portfolios AS p ON p.id = a.portfolio_id
      WHERE a.id = ? AND (
        (p.id = ? AND ${hasSession("p.id")})
        OR (p.visibility = 'public' AND EXISTS (SELECT 1 FROM json_each(p.published_assets) WHERE value = a.id))
      )
    `).bind(id, owner?.portfolioId ?? "", owner?.digest ?? "", Date.now()).first<AssetRow>();
  },
};

const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function addImage(request: Request, owner: OwnerSession) {
  const bytes = await readBody(request, "image/webp", maximumImageBytes);
  return assetStore.add(owner, bytes, inspectWebp(bytes));
}

export function removeImage(owner: OwnerSession, id: string) {
  if (!idPattern.test(id)) throw new ApiError(404, "Image unavailable.");
  return assetStore.remove(owner, id);
}

export async function serveImage(request: Request, id?: string) {
  if (!id || !idPattern.test(id)) return unavailable();
  const asset = await assetStore.read(id, await getSession(request));
  if (!asset) return unavailable();
  const headers = {
    ...privateHeaders,
    "Content-Type": asset.mime,
    "Content-Length": String(asset.bytes),
  };
  if (request.method === "HEAD") return new Response(null, { headers });
  const body = Array.isArray(asset.body) ? Uint8Array.from(asset.body) : asset.body;
  return new Response(body, { headers });
}
