/**
 * The generic dashboard editor shows a list and a form for 1 collection.
 * The editor controls save actions, field errors, demo marks, filters,
 * search, order buttons, R2 image uploads, steps, and ratings. Each page
 * gives the field definitions. The editor controls the DOM structure
 * from src/components/EditorShell.astro.
 */
import {
  ApiError,
  api,
  apiUpload,
  applyValidationErrors,
  clearFieldErrors,
  clearFormMessage,
  confirmAction,
  escapeHtml,
  markSaved,
  setSaving,
  showFormError,
  toast,
} from './api';
import { checkboxDraw, icon } from './icons';
import { dateFieldHtml, dmyToIso, enhanceDateFields, setDateField } from './date-field';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'date'
  | 'range'
  | 'number'
  | 'checkbox'
  | 'rating'
  | 'ladder'
  | 'image';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  hint?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  folder?: string;
  rows?: number;
  half?: boolean;
}

export interface EditorConfig {
  collection: string;
  singular: string;
  plural: string;
  icon: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  titleOf: (item: any) => string;
  /** Meta facts for a row. A list gives 1 span for each fact. */
  subOf: (item: any) => string | string[];
  chipOf?: (item: any) => { label: string; className: string } | null;
  thumbOf?: (item: any) => string | null;
}

export function initEditor(config: EditorConfig): void {
  const rootFound = document.querySelector<HTMLElement>('[data-editor]');
  if (!rootFound) return;
  const root: HTMLElement = rootFound;
  const listEl = root.querySelector<HTMLElement>('[data-item-list]')!;
  const formPanel = root.querySelector<HTMLElement>('[data-form-panel]')!;
  const form = root.querySelector<HTMLFormElement>('[data-editor-form]')!;
  const formTitle = root.querySelector<HTMLElement>('[data-form-title]')!;
  const formSub = root.querySelector<HTMLElement>('[data-form-sub]')!;
  const message = root.querySelector<HTMLElement>('[data-form-message]')!;
  const saveButton = root.querySelector<HTMLButtonElement>('[data-save]')!;
  const deleteButton = root.querySelector<HTMLButtonElement>('[data-delete]')!;
  const draftNote = root.querySelector<HTMLElement>('[data-draft-note]')!;
  const searchInput = root.querySelector<HTMLInputElement>('[data-search]')!;
  const addButton = root.querySelector<HTMLButtonElement>('[data-add]')!;
  const clearDemoButton = root.querySelector<HTMLButtonElement>('[data-clear-demo]')!;
  const emptyEl = root.querySelector<HTMLElement>('[data-list-empty]')!;
  const countEl = root.querySelector<HTMLElement>('[data-list-count]')!;

  let items: any[] = [];
  let selectedId: string | null = null;
  let filter: 'all' | 'mine' | 'demo' = 'all';
  let imageKeys: Record<string, string | null> = {};
  let ratingValue: number | null = null;

  const listPath = `/api/${config.collection}`;
  const adminPath = `/api/admin/${config.collection}`;

  // ---------------------------------------------------------------
  // Form structure
  // ---------------------------------------------------------------
  function fieldHtml(field: FieldDef): string {
    const hint = field.hint ? `<p class="hint">${escapeHtml(field.hint)}</p>` : '';
    const label = `<label for="f-${field.name}">${escapeHtml(field.label)}</label>`;
    switch (field.type) {
      case 'textarea':
        return `<div class="field">${label}<textarea id="f-${field.name}" name="${field.name}" rows="${field.rows ?? 4}" placeholder="${escapeHtml(field.placeholder ?? '')}"></textarea>${hint}</div>`;
      case 'select':
        return `<div class="field">${label}<select id="f-${field.name}" name="${field.name}">${(field.options ?? [])
          .map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`)
          .join('')}</select>${hint}</div>`;
      case 'date':
        return `<div class="field">${label}${dateFieldHtml(`f-${field.name}`, field.name)}${hint}</div>`;
      case 'range':
        return `<div class="field">${label}<div class="range-field"><input id="f-${field.name}" name="${field.name}" type="range" min="0" max="100" step="1" /><output data-range-output>0%</output></div>${hint}</div>`;
      case 'number':
        return `<div class="field">${label}<input id="f-${field.name}" name="${field.name}" type="number" inputmode="numeric" min="0" step="1"${field.placeholder ? ` placeholder="${escapeHtml(field.placeholder)}"` : ''} />${hint}</div>`;
      case 'checkbox':
        return `<div class="field"><label class="checkbox-field"><input id="f-${field.name}" name="${field.name}" type="checkbox" />${checkboxDraw()}<span>${escapeHtml(field.label)}</span></label>${hint}</div>`;
      case 'rating':
        return `<div class="field"><span class="field-label" id="f-${field.name}-label">${escapeHtml(field.label)}</span><div class="rating-input" role="radiogroup" aria-labelledby="f-${field.name}-label" data-rating>${[1, 2, 3, 4, 5]
          .map(
            (star) =>
              `<button type="button" role="radio" aria-checked="false" aria-label="Rating ${star} of 5" data-star="${star}">${icon('star', 26)}</button>`,
          )
          .join('')}<button type="button" class="btn btn-text" data-rating-clear style="min-height:44px">Remove the rating</button></div>${hint}</div>`;
      case 'ladder':
        return `<div class="field"><span class="field-label">${escapeHtml(field.label)}</span><div class="ladder-editor" data-ladder></div><button class="btn btn-quiet" type="button" data-ladder-add style="margin-top:10px">${icon('plus', 17)} Add a step</button>${hint}</div>`;
      case 'image':
        return `<div class="field upload-field" data-image-field="${field.name}"><span class="field-label">${escapeHtml(field.label)}</span>
          <label class="drop" data-drop>${icon('upload', 28)}<span>Put an image in this area. Or select the area to choose an image.</span><span class="meta">Use a JPEG, PNG, WebP, GIF, AVIF, or SVG image. The maximum size is 10 MB. The system removes EXIF location data from JPEG, PNG, and WebP files.</span><input type="file" accept="image/*" data-file /></label>
          <div class="upload-preview" data-preview>
            <span class="print"><img alt="Preview of the uploaded image" data-preview-img /></span>
            <span class="upload-actions">
              <button class="btn btn-quiet" type="button" data-image-replace>${icon('refresh', 17)} Replace the image</button>
              <button class="btn btn-text" type="button" data-image-remove>${icon('trash', 17)} Remove</button>
            </span>
          </div>${hint}</div>`;
      default:
        return `<div class="field">${label}<input id="f-${field.name}" name="${field.name}" type="text" placeholder="${escapeHtml(field.placeholder ?? '')}" />${hint}</div>`;
    }
  }

  function buildForm(): void {
    const container = form.querySelector<HTMLElement>('[data-fields]')!;
    let html = '';
    let pendingHalf: FieldDef | null = null;
    for (const field of config.fields) {
      if (field.half && !pendingHalf) {
        pendingHalf = field;
        continue;
      }
      if (field.half && pendingHalf) {
        html += `<div class="field-row">${fieldHtml(pendingHalf)}${fieldHtml(field)}</div>`;
        pendingHalf = null;
        continue;
      }
      if (pendingHalf) {
        html += fieldHtml(pendingHalf);
        pendingHalf = null;
      }
      html += fieldHtml(field);
    }
    if (pendingHalf) html += fieldHtml(pendingHalf);
    container.innerHTML = html;
    enhanceDateFields(container);
    wireFormControls();
  }

  function wireFormControls(): void {
    // Books: when both page fields have a value, the progress follows them.
    const pageNow = form.querySelector<HTMLInputElement>('[name="current_page"]');
    const pageAll = form.querySelector<HTMLInputElement>('[name="total_pages"]');
    const progress = form.querySelector<HTMLInputElement>('[name="progress_percent"]');
    if (pageNow && pageAll && progress) {
      const follow = () => {
        const now = Number(pageNow.value);
        const all = Number(pageAll.value);
        if (pageNow.value !== '' && pageAll.value !== '' && all > 0 && now >= 0 && now <= all) {
          progress.value = String(Math.round((now / all) * 100));
          progress.dispatchEvent(new Event('input', { bubbles: true }));
        }
      };
      pageNow.addEventListener('input', follow);
      pageAll.addEventListener('input', follow);
    }
    form.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((range) => {
      const output = range.closest('.range-field')?.querySelector('output');
      const sync = () => {
        if (output) output.textContent = `${range.value}%`;
      };
      range.addEventListener('input', sync);
      sync();
    });
    form.querySelectorAll<HTMLElement>('[data-rating]').forEach((group) => {
      group.querySelectorAll<HTMLButtonElement>('[data-star]').forEach((button) => {
        button.addEventListener('click', () => setRating(Number(button.dataset.star)));
        button.addEventListener('mouseenter', () =>
          paintRating(Number(button.dataset.star)),
        );
      });
      group.addEventListener('mouseleave', () => paintRating(ratingValue ?? 0));
      group
        .querySelector<HTMLButtonElement>('[data-rating-clear]')
        ?.addEventListener('click', () => setRating(null));
    });
    form.querySelector('[data-ladder-add]')?.addEventListener('click', () => {
      addLadderRow('', false);
      markDirty();
    });
    form.querySelectorAll<HTMLElement>('[data-image-field]').forEach((fieldEl) => {
      const name = fieldEl.dataset.imageField!;
      const field = config.fields.find((entry) => entry.name === name)!;
      const input = fieldEl.querySelector<HTMLInputElement>('[data-file]')!;
      const drop = fieldEl.querySelector<HTMLElement>('[data-drop]')!;
      const choose = () => input.click();
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (file) await uploadImage(field, file);
        input.value = '';
      });
      drop.addEventListener('dragover', (event) => {
        event.preventDefault();
        drop.classList.add('dragging');
      });
      drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
      drop.addEventListener('drop', async (event) => {
        event.preventDefault();
        drop.classList.remove('dragging');
        const file = event.dataTransfer?.files?.[0];
        if (file) await uploadImage(field, file);
      });
      fieldEl
        .querySelector('[data-image-replace]')
        ?.addEventListener('click', choose);
      fieldEl.querySelector('[data-image-remove]')?.addEventListener('click', () => {
        imageKeys[name] = null;
        paintImageField(name);
        markDirty();
      });
    });
    form.addEventListener('input', markDirty);
  }

  function paintRating(value: number): void {
    form.querySelectorAll<HTMLButtonElement>('[data-star]').forEach((button) => {
      const on = Number(button.dataset.star) <= value;
      button.classList.toggle('star-on', on);
      button.setAttribute('aria-checked', String(Number(button.dataset.star) === ratingValue));
    });
  }
  function setRating(value: number | null): void {
    ratingValue = value;
    paintRating(value ?? 0);
    markDirty();
  }

  function addLadderRow(label: string, done: boolean): void {
    const ladder = form.querySelector<HTMLElement>('[data-ladder]');
    if (!ladder) return;
    const row = document.createElement('div');
    row.className = 'ladder-row';
    row.innerHTML = `
      <label class="checkbox-field" title="Step is complete">
        <input type="checkbox" data-ladder-done ${done ? 'checked' : ''} aria-label="Step is complete" />
        ${checkboxDraw()}
      </label>
      <input type="text" data-ladder-label placeholder="Write a small step." value="${escapeHtml(label)}" aria-label="Step text" />
      <button class="icon-button" type="button" data-ladder-remove aria-label="Remove the step">${icon('x', 19)}</button>`;
    row.querySelector('[data-ladder-remove]')?.addEventListener('click', () => {
      row.remove();
      markDirty();
    });
    ladder.appendChild(row);
  }

  async function uploadImage(field: FieldDef, file: File): Promise<void> {
    const fieldEl = form.querySelector<HTMLElement>(
      `[data-image-field="${field.name}"]`,
    )!;
    const drop = fieldEl.querySelector<HTMLElement>('[data-drop]')!;
    const original = drop.innerHTML;
    drop.innerHTML = `${icon('spinner', 28)}<span>The system uploads the image.</span>`;
    try {
      const result = await apiUpload<{ key: string }>(file, field.folder ?? 'misc');
      imageKeys[field.name] = result.key;
      paintImageField(field.name);
      markDirty();
      toast('The system uploaded the image. Save the entry to keep the image.');
    } catch (error) {
      showFormError(message, error);
    } finally {
      drop.innerHTML = original;
      // The system replaced the file input. The code connects the new input again.
      wireImageInput(field);
    }
  }

  function wireImageInput(field: FieldDef): void {
    const fieldEl = form.querySelector<HTMLElement>(
      `[data-image-field="${field.name}"]`,
    );
    const input = fieldEl?.querySelector<HTMLInputElement>('[data-file]');
    if (!input || input.dataset.wired) return;
    input.dataset.wired = '1';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (file) await uploadImage(field, file);
      input.value = '';
    });
  }

  function paintImageField(name: string): void {
    const fieldEl = form.querySelector<HTMLElement>(`[data-image-field="${name}"]`);
    if (!fieldEl) return;
    const key = imageKeys[name];
    const drop = fieldEl.querySelector<HTMLElement>('[data-drop]')!;
    const preview = fieldEl.querySelector<HTMLElement>('[data-preview]')!;
    const img = fieldEl.querySelector<HTMLImageElement>('[data-preview-img]')!;
    if (key) {
      img.src = `/media/${key.split('/').map(encodeURIComponent).join('/')}`;
      preview.classList.add('show');
      drop.style.display = 'none';
    } else {
      img.removeAttribute('src');
      preview.classList.remove('show');
      drop.style.display = '';
    }
  }

  // ---------------------------------------------------------------
  // Form values
  // ---------------------------------------------------------------
  function fillForm(item: any | null): void {
    clearFieldErrors(form);
    clearFormMessage(message);
    imageKeys = {};
    ratingValue = null;
    const values = item ?? config.defaults;
    for (const field of config.fields) {
      const value = values[field.name];
      if (field.type === 'image') {
        imageKeys[field.name] = (value as string | null) ?? null;
        paintImageField(field.name);
      } else if (field.type === 'ladder') {
        const ladder = form.querySelector<HTMLElement>('[data-ladder]');
        if (ladder) ladder.innerHTML = '';
        const steps = Array.isArray(value) ? value : [];
        if (steps.length === 0) addLadderRow('', false);
        for (const step of steps) addLadderRow(step.label ?? '', Boolean(step.done));
      } else if (field.type === 'rating') {
        ratingValue = typeof value === 'number' ? value : null;
        paintRating(ratingValue ?? 0);
      } else if (field.type === 'checkbox') {
        const input = form.querySelector<HTMLInputElement>(`[name="${field.name}"]`);
        if (input) input.checked = Boolean(value);
      } else if (field.type === 'date') {
        setDateField(form.querySelector<HTMLInputElement>(`[name="${field.name}"]`), value as string | null);
      } else {
        const input = form.querySelector(`[name="${field.name}"]`) as
          | HTMLInputElement
          | null;
        if (input) {
          input.value = value === null || value === undefined ? '' : String(value);
          input.dispatchEvent(new Event('input', { bubbles: false }));
        }
      }
    }
    draftNote.textContent = item
      ? item.is_demo
        ? 'This entry is a demo entry. Save the entry to keep the entry.'
        : ''
      : 'This entry is new. Select Save to save the entry.';
  }

  let dateErrors: string[] = [];
  function readForm(): Record<string, unknown> {
    dateErrors = [];
    const payload: Record<string, unknown> = {};
    for (const field of config.fields) {
      if (field.type === 'image') {
        payload[field.name] = imageKeys[field.name] ?? null;
      } else if (field.type === 'ladder') {
        payload[field.name] = Array.from(
          form.querySelectorAll<HTMLElement>('.ladder-row'),
        )
          .map((row) => ({
            label: row.querySelector<HTMLInputElement>('[data-ladder-label]')!.value.trim(),
            done: row.querySelector<HTMLInputElement>('[data-ladder-done]')!.checked,
          }))
          .filter((step) => step.label.length > 0);
      } else if (field.type === 'rating') {
        payload[field.name] = ratingValue;
      } else if (field.type === 'checkbox') {
        payload[field.name] =
          form.querySelector<HTMLInputElement>(`[name="${field.name}"]`)?.checked ?? false;
      } else if (field.type === 'number') {
        const raw = form.querySelector<HTMLInputElement>(`[name="${field.name}"]`)?.value.trim() ?? '';
        payload[field.name] = raw === '' ? null : Number(raw);
      } else if (field.type === 'range') {
        payload[field.name] = Number(
          form.querySelector<HTMLInputElement>(`[name="${field.name}"]`)?.value ?? 0,
        );
      } else if (field.type === 'date') {
        const text =
          form.querySelector<HTMLInputElement>(`[name="${field.name}"]`)?.value ?? '';
        const iso = dmyToIso(text);
        if (iso === null) dateErrors.push(`${field.name} Enter a correct date in the format dd/mm/yyyy, for example 21/12/2026.`);
        payload[field.name] = iso || null;
      } else {
        payload[field.name] =
          (form.querySelector(`[name="${field.name}"]`) as HTMLInputElement | null)
            ?.value ?? '';
      }
    }
    const current = items.find((item) => item.id === selectedId);
    payload.sort_order = current?.sort_order ?? items.length;
    return payload;
  }

  let dirty = false;
  function markDirty(): void {
    if (dirty) return;
    dirty = true;
    draftNote.textContent = 'The entry has changes with no save.';
  }
  function markClean(note: string): void {
    dirty = false;
    draftNote.textContent = note;
  }

  // ---------------------------------------------------------------
  // List rendering
  // ---------------------------------------------------------------
  function visibleItems(): any[] {
    const query = searchInput.value.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'mine' && item.is_demo) return false;
      if (filter === 'demo' && !item.is_demo) return false;
      const subText = [config.subOf(item)].flat().join(' ');
      if (query && !`${config.titleOf(item)} ${subText}`.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }

  function renderList(): void {
    const visible = visibleItems();
    const demoCount = items.filter((item) => item.is_demo).length;
    countEl.textContent = `${items.length} ${items.length === 1 ? config.singular : config.plural}${demoCount ? `, ${demoCount} demo` : ''}`;
    clearDemoButton.hidden = demoCount === 0;
    emptyEl.hidden = visible.length !== 0;
    if (visible.length === 0) {
      emptyEl.innerHTML =
        items.length === 0
          ? `${icon(config.icon, 64)}<h2>No entries exist.</h2><p>Use the button in this section to add the first ${escapeHtml(config.singular)}.</p>`
          : `<h2>No entries match the search.</h2><p>Change the search text or the filter.</p><button class="btn btn-text" type="button" data-reset-filters>Show all entries</button>`;
      emptyEl.querySelector('[data-reset-filters]')?.addEventListener('click', () => {
        searchInput.value = '';
        setFilter('all');
      });
    }
    listEl.innerHTML = visible
      .map((item) => {
        const chip = config.chipOf?.(item);
        const thumb = config.thumbOf?.(item);
        return `<li class="item-row ${item.id === selectedId ? 'selected' : ''}" data-row="${item.id}">
          <span class="grip" aria-hidden="true">${icon('grip', 16)}</span>
          ${thumb ? `<img class="item-thumb" src="${escapeHtml(thumb)}" alt="" loading="lazy" />` : ''}
          <span class="item-main">
            <span class="item-title">${escapeHtml(config.titleOf(item))}</span>
            <span class="item-sub">${[config.subOf(item)]
              .flat()
              .filter(Boolean)
              .map((part) => `<span class="item-sub-part">${escapeHtml(part)}</span>`)
              .join(' ')}</span>
          </span>
          ${chip ? `<span class="chip ${escapeHtml(chip.className)}">${escapeHtml(chip.label)}</span>` : ''}
          ${item.is_demo ? '<span class="chip chip-demo">Demo</span>' : ''}
          <span class="row-actions">
            <button class="icon-button" type="button" data-move="-1" aria-label="Move the entry up">${icon('chevron-up', 18)}</button>
            <button class="icon-button" type="button" data-move="1" aria-label="Move the entry down">${icon('chevron-down', 18)}</button>
            <button class="icon-button" type="button" data-edit aria-label="Edit the entry ${escapeHtml(config.titleOf(item))}">${icon('edit', 19)}</button>
            <button class="icon-button danger" type="button" data-row-delete aria-label="Delete the entry ${escapeHtml(config.titleOf(item))}">${icon('trash', 19)}</button>
          </span>
        </li>`;
      })
      .join('');
    listEl.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
      const id = row.dataset.row!;
      row.querySelector('[data-edit]')?.addEventListener('click', () => select(id, true));
      row.querySelector('[data-row-delete]')?.addEventListener('click', () => {
        void deleteItem(items.find((item) => item.id === id));
      });
      row.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
        button.addEventListener('click', () =>
          void moveItem(id, Number(button.dataset.move)),
        );
      });
    });
  }

  function setFilter(next: typeof filter): void {
    filter = next;
    root.querySelectorAll<HTMLButtonElement>('[data-list-filter]').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.listFilter === next));
    });
    renderList();
  }

  async function load(): Promise<void> {
    try {
      const data = await api<{ items: any[] }>(listPath);
      items = data.items;
      renderList();
    } catch (error) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      emptyEl.innerHTML = `<h2>The system cannot load the list.</h2><p>${escapeHtml(error instanceof ApiError ? error.message : 'Try again.')}</p>`;
    }
  }

  function select(id: string | null, scroll = false): void {
    selectedId = id;
    const item = items.find((entry) => entry.id === id) ?? null;
    formTitle.innerHTML = `${icon(config.icon, 22)} ${item ? `Edit the ${escapeHtml(config.singular)}` : `Add a ${escapeHtml(config.singular)}`}`;
    formSub.textContent = item
      ? config.titleOf(item)
      : `Add a new ${config.singular} to the site.`;
    deleteButton.hidden = !item;
    fillForm(item);
    dirty = false;
    renderList();
    if (scroll) formPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function moveItem(id: string, direction: number): Promise<void> {
    const index = items.findIndex((item) => item.id === id);
    const other = items[index + direction];
    if (index < 0 || !other) return;
    const item = items[index];
    const itemOrder = item.sort_order;
    const otherOrder = other.sort_order;
    // The code first corrects equal order values. Manual edits can
    // give 2 entries the same order value.
    const base = Math.min(itemOrder, otherOrder);
    try {
      await api(`${adminPath}/${item.id}`, {
        method: 'PATCH',
        body: { sort_order: base + (direction > 0 ? 1 : 0) },
      });
      await api(`${adminPath}/${other.id}`, {
        method: 'PATCH',
        body: { sort_order: base + (direction > 0 ? 0 : 1) },
      });
      items[index] = other;
      items[index + direction] = item;
      item.sort_order = base + (direction > 0 ? 1 : 0);
      other.sort_order = base + (direction > 0 ? 0 : 1);
      renderList();
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'The system cannot change the order. Try again.');
      await load();
    }
  }

  async function deleteItem(item: any): Promise<void> {
    if (!item) return;
    const done = await confirmAction({
      title: `Delete the ${config.singular}?`,
      body: `The system removes "${config.titleOf(item)}" from the site. You cannot restore the entry.`,
      confirmLabel: 'Delete the entry',
      successMessage: 'The system deleted the entry.',
      action: async () => {
        await api(`${adminPath}/${item.id}`, { method: 'DELETE' });
      },
    });
    if (done) {
      items = items.filter((entry) => entry.id !== item.id);
      if (selectedId === item.id) select(null);
      renderList();
      toast('The system deleted the entry.');
    }
  }

  // ---------------------------------------------------------------
  // Event connections
  // ---------------------------------------------------------------
  buildForm();
  root.querySelectorAll<HTMLButtonElement>('[data-list-filter]').forEach((tab) => {
    tab.addEventListener('click', () =>
      setFilter(tab.dataset.listFilter as typeof filter),
    );
  });
  searchInput.addEventListener('input', renderList);
  addButton.addEventListener('click', () => select(null, true));
  deleteButton.addEventListener('click', () => {
    void deleteItem(items.find((item) => item.id === selectedId));
  });
  clearDemoButton.addEventListener('click', async () => {
    const demoItems = items.filter((item) => item.is_demo);
    if (demoItems.length === 0) return;
    const done = await confirmAction({
      title: `Remove the demo ${config.plural}?`,
      body: 'The system removes demo entries with no edits in this section. The system keeps entries with your edits.',
      counts: [{ label: `Demo ${config.plural}`, count: demoItems.length }],
      confirmLabel: 'Remove the demo entries',
      successMessage: 'The system removed the demo entries.',
      action: async () => {
        for (const item of demoItems) {
          await api(`${adminPath}/${item.id}`, { method: 'DELETE' });
        }
      },
    });
    if (done) {
      items = items.filter((item) => !item.is_demo);
      if (selectedId && !items.some((item) => item.id === selectedId)) select(null);
      renderList();
      toast('The system removed the demo entries from this section.');
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    clearFormMessage(message);
    const wasDemo = items.find((item) => item.id === selectedId)?.is_demo;
    setSaving(saveButton, true);
    try {
      const payload = readForm();
      if (dateErrors.length) {
        throw new ApiError(400, 'validation', 'Correct the dates. Use the format dd/mm/yyyy.', dateErrors);
      }
      const result = selectedId
        ? await api<{ item: any }>(`${adminPath}/${selectedId}`, {
            method: 'PUT',
            body: payload,
          })
        : await api<{ item: any }>(adminPath, { method: 'POST', body: payload });
      const saved = result.item;
      const index = items.findIndex((item) => item.id === saved.id);
      if (index >= 0) items[index] = saved;
      else items.push(saved);
      selectedId = saved.id;
      markSaved(saveButton);
      const time = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      markClean(`The system saved the entry at ${time}.`);
      formTitle.innerHTML = `${icon(config.icon, 22)} Edit the ${escapeHtml(config.singular)}`;
      formSub.textContent = config.titleOf(saved);
      deleteButton.hidden = false;
      renderList();
      toast(wasDemo ? 'The system saved the entry. The system keeps the entry after demo removal.' : 'The system saved the entry.');
    } catch (error) {
      setSaving(saveButton, false);
      applyValidationErrors(form, error);
      showFormError(message, error);
    }
  });

  void load().then(() => select(items[0]?.id ?? null));
}
