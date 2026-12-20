/**
 * Cloudflare Turnstile widget, mounted only when the owner has
 * configured keys (the server passes the public site key to the
 * page). Rendered explicitly so the widget theme matches the site
 * theme, and re-rendered if the visitor flips light/dark while
 * the form is open. The token lands in a hidden input named
 * cf-turnstile-response inside the mount element, as Turnstile
 * itself creates it; forms read it from there and send it as
 * turnstile_token for server side verification.
 */

interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      theme: 'light' | 'dark';
      size: 'flexible';
      appearance: 'always';
      'error-callback': () => void;
      'expired-callback': () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
  reset: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __turnstileLoading?: Promise<TurnstileApi>;
  }
}

const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!window.__turnstileLoading) {
    window.__turnstileLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.turnstile) resolve(window.turnstile);
        else reject(new Error('Turnstile did not load.'));
      };
      script.onerror = () => reject(new Error('Turnstile did not load.'));
      document.head.appendChild(script);
    });
  }
  return window.__turnstileLoading;
}

export interface TurnstileMount {
  /** Current widget token, or empty when not completed yet. */
  token: () => string;
  /** Fresh challenge after a failed submit; tokens are single use. */
  reset: () => void;
}

export function mountTurnstile(
  element: HTMLElement,
  siteKey: string,
): TurnstileMount {
  let widgetId: string | null = null;
  let api: TurnstileApi | null = null;

  const theme = (): 'light' | 'dark' =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

  const render = () => {
    if (!api) return;
    if (widgetId) {
      try {
        api.remove(widgetId);
      } catch {
        /* already gone */
      }
      widgetId = null;
    }
    element.innerHTML = '';
    widgetId = api.render(element, {
      sitekey: siteKey,
      theme: theme(),
      size: 'flexible',
      appearance: 'always',
      'error-callback': () => undefined,
      'expired-callback': () => undefined,
    });
  };

  loadTurnstile()
    .then((loaded) => {
      api = loaded;
      render();
    })
    .catch(() => {
      element.innerHTML =
        '<p class="hint">The spam check could not load. Check the connection and reload the page.</p>';
    });

  // Keep the widget in step with the site theme toggle.
  const observer = new MutationObserver(() => render());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  return {
    token: () =>
      element.querySelector<HTMLInputElement>(
        'input[name="cf-turnstile-response"]',
      )?.value ?? '',
    reset: () => {
      if (api && widgetId) {
        try {
          api.reset(widgetId);
        } catch {
          render();
        }
      }
    },
  };
}
