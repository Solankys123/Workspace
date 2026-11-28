import { timingSafeEqual } from "node:crypto";
import { db, settings } from "./db";
import { ApiError } from "./http";

const secondsPerDay = 24 * 60 * 60;
const sessionLifetime = 30 * secondsPerDay;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const recoveryPattern = /^fv1\.([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([A-Za-z0-9_-]{43})$/;
const encoder = new TextEncoder();

export interface OwnerSession {
  portfolioId: string;
  slug: string;
  digest: string;
  csrfToken: string;
}

export function onLoopback(request: Request) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);
}

export function developmentRequest(request: Request) {
  return onLoopback(request) && (import.meta.env.DEV || settings.LOCAL_HTTP === "true");
}

function cookieOptions(request: Request) {
  if (new URL(request.url).protocol === "https:") return { name: "__Host-folioverse", secure: "; Secure" };
  if (developmentRequest(request)) return { name: "folioverse-local", secure: "" };
  return null;
}

export function verifyOrigin(request: Request) {
  if (!cookieOptions(request)) throw new ApiError(403, "Use a secure connection to manage your portfolio.");
  const origin = request.headers.get("Origin");
  if (origin !== new URL(request.url).origin) {
    throw new ApiError(403, "The request must come from this site.");
  }
}

export function randomSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sessionDigest(token: string) {
  return digest(`folioverse-session-v1:${token}`);
}

function sessionCsrf(token: string) {
  return digest(`folioverse-csrf-v1:${token}`);
}

export async function newRecoveryCredential(portfolioId: string) {
  const recoveryKey = `fv1.${portfolioId}.${randomSecret()}`;
  return { recoveryKey, recoveryDigest: await digest(recoveryKey) };
}

export function recoveryOwnerId(recoveryKey: string) {
  return recoveryPattern.exec(recoveryKey)?.[1] ?? null;
}

export async function newSessionCredential() {
  const token = randomSecret();
  const [tokenDigest, csrfToken] = await Promise.all([sessionDigest(token), sessionCsrf(token)]);
  return { token, tokenDigest, csrfToken, expires: Date.now() + sessionLifetime * 1000 };
}

export function ownerCookie(request: Request, token = "") {
  const options = cookieOptions(request);
  if (!options) throw new ApiError(403, "Use a secure connection to manage your portfolio.");
  const ttl = token ? sessionLifetime : 0;
  return `${options.name}=${token}; Path=/; Max-Age=${ttl}; HttpOnly; SameSite=Lax${options.secure}`;
}

/** SQL ownership guard for writes. The caller binds digest and current time at the placeholders. */
export function hasSession(portfolioColumn: string) {
  return `EXISTS (
    SELECT 1 FROM owner_sessions AS s
    JOIN owner_credentials AS c ON c.portfolio_id = s.portfolio_id AND c.generation = s.generation
    WHERE s.portfolio_id = ${portfolioColumn} AND s.token_digest = ? AND s.expires_at > ?
  )`;
}

function requestSessionToken(request: Request): string | null {
  const options = cookieOptions(request);
  if (!options) return null;
  const cookie = request.headers.get("Cookie")?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${options.name}=`));
  const token = cookie?.slice(options.name.length + 1);
  return token && tokenPattern.test(token) ? token : null;
}

// This only identifies a candidate session. The SQL hasSession guard must
// validate ownership, expiration and credential generation before serving data.
export async function requestSessionDigest(request: Request): Promise<string> {
  const token = requestSessionToken(request);
  return token ? sessionDigest(token) : "";
}

export async function getSession(request: Request): Promise<OwnerSession | null> {
  const token = requestSessionToken(request);
  if (!token) return null;
  const tokenDigest = await sessionDigest(token);
  const row = await db.prepare(`
    SELECT p.id AS portfolioId, p.slug
    FROM owner_sessions AS s
    JOIN owner_credentials AS c ON c.portfolio_id = s.portfolio_id AND c.generation = s.generation
    JOIN portfolios AS p ON p.id = s.portfolio_id
    WHERE s.token_digest = ? AND s.expires_at > ?
  `).bind(tokenDigest, Date.now()).first<{ portfolioId: string; slug: string }>();
  return row && { ...row, digest: tokenDigest, csrfToken: await sessionCsrf(token) };
}

export async function requireSession(request: Request, write = false): Promise<OwnerSession> {
  if (write) verifyOrigin(request);
  const owner = await getSession(request);
  if (!owner) throw new ApiError(401, "Restore ownership to continue.");
  if (write) {
    const submitted = request.headers.get("X-CSRF-Token") ?? "";
    if (!/^[0-9a-f]{64}$/.test(submitted) ||
      !timingSafeEqual(encoder.encode(submitted), encoder.encode(owner.csrfToken))) {
      throw new ApiError(403, "This Studio session could not verify the request. Reload and try again.");
    }
  }
  return owner;
}

export function confirmSwitch(current: OwnerSession | null, confirmed?: boolean, target?: string) {
  if (current && current.portfolioId !== target && !confirmed) {
    throw new ApiError(409, "Save the current profile’s recovery key and confirm before switching profiles.");
  }
}
