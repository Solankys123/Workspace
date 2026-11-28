import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async ({ url }, next) => {
  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (/^\/(?:u|media|studio|api)(?:\/|$)/.test(url.pathname) ||
      /^\/(?:create|recover)\/?$/.test(url.pathname)) {
    headers.set('Cache-Control', 'private, no-store');
    headers.set('Referrer-Policy', 'no-referrer');
    if (!/^\/u(?:\/|$)/.test(url.pathname) || response.status >= 400) {
      headers.set('X-Robots-Tag', 'noindex');
    }
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});
