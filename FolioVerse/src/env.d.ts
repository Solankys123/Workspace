declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    REGISTRATION_OPEN?: string;
    LOCAL_HTTP?: string;
  }
}
