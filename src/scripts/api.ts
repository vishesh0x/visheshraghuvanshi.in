/**
 * The helpers control JSON API calls, status messages, save button
 * states, form errors, and confirmation dialogs. The dashboard and
 * the auth pages use the helpers. The helpers use the server error shape.
 */
import { icon } from './icons';

export class ApiError extends Error {
  status: number;
  code: string;
  details: string[];
  constructor(status: number, code: string, message: string, details: string[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      headers: options.body !== undefined ? { 'content-type': 'application/json' } : {},
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'The network request failed. Check the connection. Then try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = (data as any)?.error ?? {};
    throw new ApiError(
      response.status,
      error.code ?? 'unknown',
      error.message ?? 'The server has an error. Try again.',
      Array.isArray(error.details) ? error.details : [],
    );
  }
  return data as T;
}

export async function apiUpload<T = any>(file: File, folder: string): Promise<T> {
  const form = new FormData();
  form.set('file', file);
  form.set('folder', folder);
  let response: Response;
  try {
    response = await fetch('/api/admin/upload', { method: 'POST', body: form });
  } catch {
    throw new ApiError(0, 'network', 'The upload failed because of a network error. Try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = (data as any)?.error ?? {};
    throw new ApiError(response.status, error.code ?? 'unknown', error.message ?? 'The upload failed. Try again.');
  }
  return data as T;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer: number | undefined;
export function toast(message: string): void {
  let element = document.querySelector<HTMLElement>('.toast');
  if (!element) {
    element = document.createElement('div');
    element.className = 'toast';
    element.setAttribute('role', 'status');
    document.body.appendChild(element);
  }
  element.innerHTML = `${icon('check-circle', 19)}<span>${escapeHtml(message)}</span>`;
  element.classList.remove('show');
  // The system starts the check animation again for each message.
  void element.offsetWidth;
  element.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element?.classList.remove('show'), 3400);
}

/** The function shows the busy state and the spinner on a button. */
export function setSaving(button: HTMLButtonElement, saving: boolean, label = 'Saving…'): void {
  if (saving) {
    button.dataset.original = button.innerHTML;
    button.disabled = true;
    button.classList.add('is-saving');
    button.innerHTML = `${icon('spinner', 19)}<span>${label}</span>`;
  } else {
    button.disabled = false;
    button.classList.remove('is-saving');
    if (button.dataset.original) button.innerHTML = button.dataset.original;
  }
}

/** The function shows a check mark and a success label on a button. */
export function markSaved(button: HTMLButtonElement, label = 'Saved'): void {
  const original = button.dataset.original ?? button.innerHTML;
  button.disabled = false;
  button.classList.remove('is-saving');
  button.classList.add('is-saved');
  button.innerHTML = `<span class="btn-check">${icon('check', 19)}</span><span>${escapeHtml(label)}</span>`;
  window.setTimeout(() => {
    button.classList.remove('is-saved');
    button.innerHTML = original;
    delete button.dataset.original;
  }, 1700);
}

/** With onFields, all the details show at their fields, so the box has only the message. */
export function showFormError(container: HTMLElement, error: unknown, onFields = false): void {
  const apiError =
    error instanceof ApiError
      ? error
      : new ApiError(0, 'unknown', 'Something went wrong. Try again.');
  const details = apiError.details.length && !onFields
    ? `<ul>${apiError.details.map((detail) => `<li>${escapeHtml(detail)}</li>`).join('')}</ul>`
    : '';
  container.className = 'form-message error show';
  container.innerHTML = `${icon('alert', 20)}<div><strong>${escapeHtml(apiError.message)}</strong>${details}</div>`;
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function showFormSuccess(container: HTMLElement, message: string): void {
  container.className = 'form-message success show';
  container.innerHTML = `${icon('check-circle', 20)}<div>${escapeHtml(message)}</div>`;
}

export function clearFormMessage(container: HTMLElement): void {
  container.className = 'form-message';
  container.innerHTML = '';
}

/** The function shows an error under 1 field. */
export function setFieldError(form: HTMLElement, name: string, message: string): void {
  const input = form.querySelector<HTMLElement>(`[name="${name}"]`);
  const field = input?.closest('.field');
  if (!field) return;
  field.classList.add('has-error');
  let error = field.querySelector<HTMLElement>('.field-error');
  if (!error) {
    error = document.createElement('p');
    error.className = 'field-error';
    field.appendChild(error);
  }
  error.innerHTML = `${icon('alert', 16)}<span>${escapeHtml(message)}</span>`;
}

export function clearFieldErrors(form: HTMLElement): void {
  form.querySelectorAll('.field.has-error').forEach((field) => {
    field.classList.remove('has-error');
  });
  // The old message goes too, so a fixed field shows no error.
  form.querySelectorAll('.field-error').forEach((error) => error.remove());
}

/** "email must be valid" becomes "This must be valid": the label already names the field. */
export function fieldMessage(detail: string): string {
  const rest = detail.slice(detail.indexOf(' ') + 1);
  return /^[A-Z]/.test(rest) ? rest : `This ${rest}`;
}

/**
 * The function puts each server validation detail on the correct field.
 * The function returns true if every detail matches a field.
 */
export function applyValidationErrors(form: HTMLElement, error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = error.details.length > 0;
  for (const detail of error.details) {
    const fieldName = detail.split(' ')[0];
    if (form.querySelector(`[name="${fieldName}"]`)) {
      setFieldError(form, fieldName, fieldMessage(detail));
    } else {
      applied = false;
    }
  }
  return applied;
}

export interface ConfirmOptions {
  title: string;
  body: string;
  confirmLabel: string;
  counts?: { label: string; count: number }[];
  successMessage?: string;
  action: () => Promise<void>;
}

/**
 * The function shows a confirmation dialog. The function runs the
 * action after confirmation. The dialog shows the success state and
 * then closes. The promise gives true after a complete action.
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'confirm-dialog';
    const counts = options.counts?.length
      ? `<ul class="confirm-counts">${options.counts
          .map(
            (row) =>
              `<li><span>${escapeHtml(row.label)}</span><span class="leader"></span><span class="count">${row.count}</span></li>`,
          )
          .join('')}</ul>`
      : '';
    dialog.innerHTML = `
      <div class="confirm-inner">
        
        <div data-confirm-main>
          <h2>${escapeHtml(options.title)}</h2>
          <p>${escapeHtml(options.body)}</p>
          ${counts}
          <div class="form-message" data-confirm-error role="alert"></div>
          <div class="confirm-actions">
            <button class="btn btn-quiet" type="button" data-cancel>Cancel</button>
            <button class="btn btn-primary" type="button" data-confirm>${escapeHtml(options.confirmLabel)}</button>
          </div>
        </div>
        <div class="confirm-success" data-confirm-success hidden>
          ${icon('check-circle', 56)}
          <h2 style="margin-top:16px">${escapeHtml(options.successMessage ?? 'The action is complete.')}</h2>
        </div>
      </div>`;
    document.body.appendChild(dialog);
    const confirmButton = dialog.querySelector<HTMLButtonElement>('[data-confirm]')!;
    const cancelButton = dialog.querySelector<HTMLButtonElement>('[data-cancel]')!;
    const errorBox = dialog.querySelector<HTMLElement>('[data-confirm-error]')!;
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    cancelButton.addEventListener('click', () => finish(false));
    dialog.addEventListener('cancel', () => finish(false));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) finish(false);
    });
    confirmButton.addEventListener('click', async () => {
      setSaving(confirmButton, true);
      cancelButton.disabled = true;
      clearFormMessage(errorBox);
      try {
        await options.action();
        dialog.querySelector<HTMLElement>('[data-confirm-main]')!.hidden = true;
        dialog.querySelector<HTMLElement>('[data-confirm-success]')!.hidden = false;
        window.setTimeout(() => finish(true), 1100);
      } catch (error) {
        setSaving(confirmButton, false);
        cancelButton.disabled = false;
        showFormError(errorBox, error);
      }
    });
    dialog.showModal();
    cancelButton.focus();
  });
}

/** The function copies text. The button then shows a check mark. */
export async function copyWithFeedback(
  button: HTMLButtonElement,
  text: string,
): Promise<void> {
  const original = button.innerHTML;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // The Clipboard API is the only copy method.
    // The old execCommand method is deprecated.
    button.innerHTML = `<span>Copy failed. Select the text and copy it.</span>`;
    window.setTimeout(() => {
      button.innerHTML = original;
    }, 2400);
    return;
  }
  button.classList.add('copied');
  button.innerHTML = `${icon('copy', 18)}<span>Copied</span>`;
  window.setTimeout(() => {
    button.classList.remove('copied');
    button.innerHTML = original;
  }, 1600);
}

/** A date as day/month/year, for example 21/12/2026. The site uses this format everywhere. */
export function formatDmy(value: string | number | Date, withTime = false): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return withTime ? `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}` : day;
}
