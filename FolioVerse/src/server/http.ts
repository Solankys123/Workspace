export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
};

export class ApiError extends Error {
  constructor(public status: number, message: string, public issues?: unknown) {
    super(message);
  }
}

export function json(body: unknown, status = 200, cookie?: string) {
  const headers = new Headers(privateHeaders);
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(body, { status, headers });
}

export function unavailable() {
  return new Response("Unavailable", { status: 404, headers: privateHeaders });
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return json({ error: error.message, issues: error.issues }, error.status);
  }
  return json({ error: "The request could not be completed. Please try again." }, 500);
}

export async function readBody(request: Request, mime: string, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  const contentType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== mime) throw new ApiError(415, `Expected ${mime}.`);

  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null && Number(contentLength) > limit) {
    throw new ApiError(413, "The request is too large.");
  }
  if (!request.body) throw new ApiError(400, "The request body is required.");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      bytes += next.value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new ApiError(413, "The request is too large.");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }

  const buffer = new Uint8Array(bytes);
  let position = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, position);
    position += chunk.byteLength;
  }
  return buffer;
}

export async function readJson(request: Request): Promise<unknown> {
  const body = await readBody(request, "application/json", 256 * 1024);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    throw new ApiError(400, "The request contains invalid JSON.");
  }
}
