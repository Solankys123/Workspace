import type { PortfolioContent } from "../../shared/schema";
import type { AssetKind } from "../../shared/media";

export interface OwnerSession {
  slug: string;
  csrfToken: string;
}

export interface OwnerAsset {
  id: string;
  kind: AssetKind;
  width: number;
  height: number;
  bytes: number;
}

export interface OwnerPortfolio {
  slug: string;
  content: PortfolioContent;
  draftRevision: number;
  publishedRevision: number | null;
  stateVersion: number;
  visibility: "private" | "public";
  assets: OwnerAsset[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; json?: unknown; body?: Blob; csrf?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = "GET", json, body, csrf, signal } = options;
  const headers = new Headers({ Accept: "application/json" });
  if (json !== undefined) headers.set("Content-Type", "application/json");
  if (body) headers.set("Content-Type", body.type);
  if (csrf) headers.set("X-CSRF-Token", csrf);
  const response = await fetch("/api/v1/" + path, {
    method,
    headers,
    body: body ?? (json === undefined ? undefined : JSON.stringify(json)),
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  const data = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    const fallback = "The request did not finish. Try again.";
    const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : fallback;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export function errorText(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) return "The request could not connect. Check your connection and retry.";
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}
