import { env } from "cloudflare:workers";

export const db = env.DB;

export interface RuntimeSettings {
  REGISTRATION_OPEN?: string;
  LOCAL_HTTP?: string;
}

export const settings: RuntimeSettings = env;
