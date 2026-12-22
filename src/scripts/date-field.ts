/**
 * A date field that always shows and takes dates as dd/mm/yyyy.
 * A native date input follows the browser language, so it can show
 * mm/dd/yyyy. This field is a text input with a calendar button. The
 * button opens the browser date picker. The API still gets ISO dates
 * (yyyy-mm-dd).
 */
import { icon } from './icons';

export const DMY_HINT = 'Use the format dd/mm/yyyy, for example 21/12/2026.';

export function isoToDmy(iso: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/** Gives '' for an empty field, the ISO date, or null for a date that is not correct. */
export function dmyToIso(text: string): string | null {
  const value = text.trim();
  if (!value) return '';
  const match = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(value);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function dateFieldHtml(id: string, name: string, iso = ''): string {
  return `<span class="date-field">
    <input id="${id}" name="${name}" type="text" inputmode="numeric" autocomplete="off"
      placeholder="dd/mm/yyyy" maxlength="10" data-dmy value="${isoToDmy(iso)}" />
    <button class="icon-button date-pick" type="button" aria-label="Choose a date from a calendar" data-date-pick>${icon('calendar', 18)}</button>
    <input class="date-native" type="date" tabindex="-1" aria-hidden="true" data-date-native />
  </span>`;
}

/** Add slashes while the person types digits: 21122026 becomes 21/12/2026. */
function autoFormat(input: HTMLInputElement): void {
  const raw = input.value;
  if (/[^\d/]/.test(raw)) return;
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2) out += `/${digits.slice(2, 4)}`;
  if (digits.length > 4) out += `/${digits.slice(4)}`;
  if (out !== raw && !raw.endsWith('/')) input.value = out;
}

export function enhanceDateFields(root: Element): void {
  root.querySelectorAll<HTMLElement>('.date-field').forEach((wrap) => {
    if (wrap.dataset.ready) return;
    wrap.dataset.ready = '1';
    const text = wrap.querySelector<HTMLInputElement>('[data-dmy]')!;
    const native = wrap.querySelector<HTMLInputElement>('[data-date-native]')!;
    const button = wrap.querySelector<HTMLButtonElement>('[data-date-pick]')!;
    text.addEventListener('input', (event) => {
      if ((event as InputEvent).inputType?.startsWith('delete')) return;
      autoFormat(text);
    });
    button.addEventListener('click', () => {
      native.value = dmyToIso(text.value) || '';
      const picker = native as HTMLInputElement & { showPicker?: () => void };
      try {
        if (picker.showPicker) picker.showPicker();
        else native.click();
      } catch {
        native.click();
      }
    });
    native.addEventListener('change', () => {
      text.value = isoToDmy(native.value);
      text.dispatchEvent(new Event('input', { bubbles: true }));
      text.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}

/** Set a field from an ISO date. */
export function setDateField(input: HTMLInputElement | null, iso: string | null | undefined): void {
  if (input) input.value = isoToDmy(iso);
}
