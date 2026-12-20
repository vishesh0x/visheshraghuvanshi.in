/// <reference types="astro/client" />

import type { AppEnv } from './lib/types';

declare global {
  namespace Cloudflare {
    /** Bindings available via `import { env } from 'cloudflare:workers'`. */
    interface Env extends AppEnv {}
  }
}

export {};
