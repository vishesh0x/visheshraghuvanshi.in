/**
 * The code adds the Cloudflare Turnstile widget only if the owner set
 * the keys. The server gives the public site key to the page. The code
 * renders the widget with the site theme. The code renders the widget
 * again after a theme change. Turnstile puts the token in a hidden
 * input with the name cf-turnstile-response. A form reads the token
 * and sends the token as turnstile_token. The server checks the token.
 */

interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme: 'light' | 'dark';
      size: 'flexible' | 'compact';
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
        else reject(new Error('The system cannot load Turnstile.'));
      };
      script.onerror = () => reject(new Error('The system cannot load Turnstile.'));
      document.head.appendChild(script);
    });
  }
  return window.__turnstileLoading;
}

export interface TurnstileMount {
  /** The function gives the current widget token. The value is empty before completion. */
  token: () => string;
  /** The function starts a new test after a failed submit. Each token works 1 time. */
  reset: () => void;
}

export function mountTurnstile(
  element: HTMLElement,
  siteKey: string,
  action: string,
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
        /* The widget does not exist. */
      }
      widgetId = null;
    }
    element.innerHTML = '';
    widgetId = api.render(element, {
      sitekey: siteKey,
      action,
      theme: theme(),
      // The flexible widget needs 300 px. A smaller space gets the compact one.
      size: element.clientWidth < 300 ? 'compact' : 'flexible',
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
        '<p class="hint">The spam check did not load. Check the connection, then reload the page.</p>';
    });

  // The code renders the widget again after a site theme change.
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
