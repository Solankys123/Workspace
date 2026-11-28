import type { APIRoute } from "astro";
import { z } from "zod";
import { slugSchema, themeSchema } from "../../../shared/schema";
import { throttle } from "../../../server/abuse";
import { addImage, removeImage } from "../../../server/assets";
import { settings } from "../../../server/db";
import { ApiError, errorResponse, json, readJson } from "../../../server/http";
import { onLoopback, requireSession, verifyOrigin } from "../../../server/owner";
import { uploadResume } from "../../../server/resume";
import {
  createPortfolio, deletePortfolio, getOwnerPortfolio, makePrivate, publishDraft,
  restoreOwnership, rotateRecoveryKey, signOut, slugAvailable, updateDraft,
} from "../../../server/portfolios";

export const prerender = false;

const switchConfirmed = z.boolean().optional();
const revision = z.number().int().positive();
const creation = z.strictObject({
  name: z.string().trim().min(1).max(80),
  role: z.string().trim().min(1).max(100),
  slug: slugSchema,
  theme: themeSchema.optional(),
  switchConfirmed,
});
const recovery = z.strictObject({ recoveryKey: z.string().trim().max(120), switchConfirmed });
const draft = z.strictObject({ content: z.unknown(), expectedRevision: revision });
const publish = z.strictObject({ expectedRevision: revision, expectedVersion: revision });
const privacy = z.strictObject({ expectedVersion: revision });
const deletion = z.strictObject({ confirmSlug: z.string().max(32) });
const empty = z.strictObject({});

async function parse<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const result = schema.safeParse(await readJson(request));
  if (!result.success) throw new ApiError(422, result.error.issues[0]?.message ?? "Check the form fields.", result.error.issues);
  return result.data;
}

export const ALL: APIRoute = async ({ request, params, url }) => {
  const route = `${request.method} ${params.action ?? ""}`;
  try {
    switch (route) {
      case "GET slug-availability": {
        await throttle(request, "slug");
        const slug = slugSchema.safeParse(url.searchParams.get("slug"));
        return json({ available: slug.success && await slugAvailable(slug.data) });
      }
      case "POST portfolios": {
        verifyOrigin(request);
        const localDev = import.meta.env.DEV && onLoopback(request);
        if (settings.REGISTRATION_OPEN !== "true" && !localDev) {
          throw new ApiError(403, "New portfolio creation is closed.");
        }
        await throttle(request, "create");
        const result = await createPortfolio(request, await parse(request, creation));
        return json(result.body, 201, result.cookie);
      }
      case "POST owner/recover": {
        verifyOrigin(request);
        await throttle(request, "recover");
        const input = recovery.safeParse(await readJson(request));
        if (!input.success) throw new ApiError(401, "That recovery key could not restore a portfolio.");
        const result = await restoreOwnership(request, input.data);
        return json(result.body, 200, result.cookie);
      }
      case "GET owner/session": {
        const { slug, csrfToken } = await requireSession(request);
        return json({ slug, csrfToken });
      }
      case "GET owner/portfolio":
        return json(await getOwnerPortfolio(await requireSession(request)));
    }

    const assetId = request.method === "DELETE" ? /^owner\/assets\/([^/]+)$/.exec(params.action ?? "")?.[1] : undefined;
    switch (route) {
      case "PATCH owner/draft":
      case "POST owner/publish":
      case "POST owner/make-private":
      case "POST owner/assets":
      case "POST owner/resume":
      case "POST owner/rotate-key":
      case "POST owner/sign-out":
      case "POST owner/sign-out-all":
      case "DELETE owner/portfolio":
        break;
      default:
        if (!assetId) throw new ApiError(404, "Unavailable.");
    }

    const owner = await requireSession(request, true);
    await throttle(request, route === "POST owner/assets" || route === "POST owner/resume" ? "upload" : "write", owner.portfolioId);
    if (assetId) {
      await removeImage(owner, assetId);
      return json({ ok: true });
    }

    switch (route) {
      case "PATCH owner/draft": {
        const input = await parse(request, draft);
        return json(await updateDraft(owner, input.content, input.expectedRevision));
      }
      case "POST owner/publish": {
        const input = await parse(request, publish);
        return json(await publishDraft(owner, input.expectedRevision, input.expectedVersion));
      }
      case "POST owner/make-private": {
        const input = await parse(request, privacy);
        return json(await makePrivate(owner, input.expectedVersion));
      }
      case "POST owner/assets":
        return json(await addImage(request, owner), 201);
      case "POST owner/resume":
        return json(await uploadResume(request, owner), 201);
      case "POST owner/rotate-key": {
        await parse(request, empty);
        const result = await rotateRecoveryKey(request, owner);
        return json(result.body, 200, result.cookie);
      }
      case "POST owner/sign-out":
      case "POST owner/sign-out-all": {
        await parse(request, empty);
        const cookie = await signOut(request, owner, route === "POST owner/sign-out-all");
        return json({ ok: true }, 200, cookie);
      }
      case "DELETE owner/portfolio": {
        const { confirmSlug } = await parse(request, deletion);
        const cookie = await deletePortfolio(request, owner, confirmSlug);
        return json({ ok: true }, 200, cookie);
      }
      default:
        throw new ApiError(404, "Unavailable.");
    }
  } catch (error) {
    return errorResponse(error);
  }
};
