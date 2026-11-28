import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

const persistState = fileURLToPath(new URL('./.wrangler/state/', import.meta.url));

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough', persistState, prerenderEnvironment: 'node' }),
  integrations: [react()],
  session: false,
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "connect-src 'self'",
        "img-src 'self' blob:",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
      ],
    },
  },
});
