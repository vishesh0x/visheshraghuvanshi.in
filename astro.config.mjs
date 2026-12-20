import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// One Cloudflare Worker serves the public site, the dashboard and the
// Hono API (mounted at /api/* from src/pages/api/[...path].ts).
//
// Pinned to @astrojs/cloudflare 14.x on purpose: adapter 15 dropped
// wrangler.toml in favour of the new cf CLI and cloudflare.config.ts.
// This project keeps the wrangler workflow (wrangler.toml, wrangler dev,
// wrangler d1 migrations, dashboard import). See README "Upgrading".
export default defineConfig({
  site: 'https://visheshraghuvanshi.in',
  output: 'server',
  adapter: cloudflare({
    // Images are served from R2 and resized with Cloudflare image
    // transformation URLs (/cdn-cgi/image/...), see src/lib/images.ts.
    // Astro's own image service is not used, so keep it passthrough and
    // avoid provisioning an Images binding.
    imageService: 'passthrough',
  }),
  // Auth sessions live in D1 (src/lib/auth.ts), not Astro sessions.
  // Turning this off stops the adapter provisioning a KV namespace.
  session: false,
});
