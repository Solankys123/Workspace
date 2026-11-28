import type { APIRoute } from "astro";
import { serveImage } from "../../server/assets";
import { errorResponse } from "../../server/http";

export const prerender = false;
export const GET: APIRoute = async ({ request, params }) => {
  try {
    return await serveImage(request, params.assetId);
  } catch (error) {
    return errorResponse(error);
  }
};
export const HEAD = GET;
