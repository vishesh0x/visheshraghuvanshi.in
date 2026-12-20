/// <reference types="astro/client" />

import type { AppEnv } from './lib/types';

declare global {
  namespace Cloudflare {
    /** The code gets the bindings from `cloudflare:workers`. */
    interface Env extends AppEnv {}
  }
}

export {};
