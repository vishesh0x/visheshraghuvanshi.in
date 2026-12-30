import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// 1 Cloudflare Worker serves the public site.
// The same Worker serves the dashboard.
// The same Worker also serves the Hono API.
// Astro mounts that API at /api/*.
// The mount file is src/pages/api/[...path].ts.
//
// The Cloudflare adapter stays at version 14.x.
//
// Adapter 15 removed wrangler.toml support.
// Adapter 15 uses the Cloudflare cf tool.
// Adapter 15 also uses cloudflare.config.ts.
// This project keeps the Wrangler workflow.
// That workflow uses wrangler.toml.
// That workflow also uses Wrangler development commands.
//
// That workflow also uses Wrangler D1 migrations.
// That workflow also uses dashboard repository import.
// The README upgrade section gives details.
export default defineConfig({
  site: 'https://www.visheshraghuvanshi.in',
  output: 'server',
  adapter: cloudflare({
    // R2 stores all uploaded images.
    // Cloudflare transformation URLs resize those images.
    // Those URLs use /cdn-cgi/image/ paths.
    // Image helper code is in src/lib/images.ts.
    // The Astro image service is not in use.
    // Passthrough mode prevents an Images binding.
    imageService: 'passthrough',
  }),
  // D1 stores authentication sessions.
  // Session code is in src/lib/auth.ts.
  // Astro sessions are not in use.
  // The false value prevents a KV namespace.
  session: false,
  // The page cache uses this value. src/lib/page-cache.ts gives the reason.
  vite: { define: { __BUILD_ID__: JSON.stringify(String(Date.now())) } },
  // The dev toolbar covers the page in local screenshots.
  devToolbar: { enabled: false },
});
