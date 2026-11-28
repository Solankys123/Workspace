import type { APIRoute } from "astro";
import { errorResponse } from "../../../server/http";
import { serveResume } from "../../../server/resume";

export const prerender = false;
export const GET: APIRoute = async ({ request, params }) => {
  try {
    return await serveResume(request, params.id);
  } catch (error) {
    return errorResponse(error);
  }
};
export const HEAD = GET;
