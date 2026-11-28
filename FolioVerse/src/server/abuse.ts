import { db } from "./db";
import { ApiError } from "./http";
import { developmentRequest, digest, randomSecret } from "./owner";

const rules = {
  create: { limit: 8, window: 3600, local: 350 },
  recover: { limit: 12, window: 900, local: 200 },
  slug: { limit: 60, window: 60, local: 500 },
  write: { limit: 90, window: 60, local: 500 },
  upload: { limit: 16, window: 60, local: 100 },
};

let keyPromise: Promise<string> | undefined;

async function getKey(): Promise<string> {
  const select = db.prepare("SELECT value FROM local_settings WHERE key = 'throttle_salt'");
  const existing = await select.first<string>("value");
  if (existing) return existing;
  await db.prepare("INSERT OR IGNORE INTO local_settings(key, value) VALUES ('throttle_salt', ?)")
    .bind(randomSecret()).run();
  const key = await select.first<string>("value");
  if (!key) throw new Error("Throttle initialization failed");
  return key;
}

function getSalt() {
  keyPromise ??= getKey().catch((error) => {
    keyPromise = undefined;
    throw error;
  });
  return keyPromise;
}

export async function throttle(request: Request, operation: keyof typeof rules, portfolioId?: string) {
  const now = Date.now();
  const rule = rules[operation];
  const duration = rule.window * 1000;
  const expiry = now - now % duration + duration;
  const local = developmentRequest(request);
  const identity = portfolioId ?? (local ? "loopback" : request.headers.get("CF-Connecting-IP") || "unknown");
  const bucket = await digest(`${await getSalt()}:${operation}:${expiry}:${identity}`);
  const [, counted] = await db.batch([
    db.prepare("DELETE FROM throttle_buckets WHERE expires_at <= ?").bind(now),
    db.prepare(`
      INSERT INTO throttle_buckets(bucket, attempts, expires_at)
      SELECT ?, 1, ?
      WHERE EXISTS (SELECT 1 FROM throttle_buckets WHERE bucket = ?)
        OR (SELECT count(*) FROM throttle_buckets) < 4096
      ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1 WHERE attempts < ?
    `).bind(bucket, expiry, bucket, local ? rule.local : rule.limit),
  ]);
  if (!counted.meta.changes) throw new ApiError(429, "Too many requests. Wait a little and try again.");
}
