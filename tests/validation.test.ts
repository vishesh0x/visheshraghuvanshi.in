import { describe, expect, it } from 'vitest';
import {
  validateBook,
  validateLifeItem,
  validateMilestone,
  validateSettings,
} from '../src/lib/validation';

describe('life item validation', () => {
  it('accepts a full item with a ladder of strings and objects', () => {
    const result = validateLifeItem(
      {
        title: 'Learn to juggle',
        horizon: 'this_year',
        status: 'in_progress',
        ladder: ['Two balls', { label: 'Three balls', done: true }, ''],
      },
      false,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.ladder).toEqual([
        { label: 'Two balls', done: false },
        { label: 'Three balls', done: true },
      ]);
    }
  });

  it('rejects bad enums and missing titles', () => {
    const result = validateLifeItem({ horizon: 'someday' }, false);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('title');
      expect(result.errors.join(' ')).toContain('horizon');
    }
  });

  it('stamps done_date when created as done without one', () => {
    const result = validateLifeItem({ title: 'Done thing', status: 'done' }, false);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.done_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('partial updates only carry provided fields', () => {
    const result = validateLifeItem({ next_rung: 'Small step' }, true);
    expect(result.ok).toBe(true);
    if (result.ok) expect(Object.keys(result.data)).toEqual(['next_rung']);
  });

  it('rejects impossible dates', () => {
    const result = validateLifeItem(
      { title: 'X', target_date: '2026-02-30' },
      false,
    );
    expect(result.ok).toBe(false);
  });
});

describe('book validation', () => {
  it('bounds progress and rating', () => {
    expect(validateBook({ title: 'B', progress_percent: 101 }, false).ok).toBe(false);
    expect(validateBook({ title: 'B', rating: 6 }, false).ok).toBe(false);
    expect(validateBook({ title: 'B', rating: null }, false).ok).toBe(true);
  });

  it('finishing a book fills progress and date', () => {
    const result = validateBook({ title: 'B', status: 'finished' }, false);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.progress_percent).toBe(100);
      expect(result.data.finished_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('milestone validation', () => {
  it('requires title and date on create', () => {
    expect(validateMilestone({}, false).ok).toBe(false);
    expect(
      validateMilestone({ title: 'Moved city', date: '2026-01-15' }, false).ok,
    ).toBe(true);
  });
});

describe('settings validation', () => {
  it('accepts dashboard editable copy and social links', () => {
    const result = validateSettings({
      display_name: 'Real Person',
      tagline: 'Hello.',
      birthdate: '1995-04-02',
      social_links: [{ label: 'GitHub', url: 'https://github.com/example' }],
    });
    expect(result.ok).toBe(true);
  });

  it('rejects unknown keys and unsafe link urls', () => {
    expect(validateSettings({ hacker: 'x' }).ok).toBe(false);
    expect(
      validateSettings({
        social_links: [{ label: 'X', url: 'javascript:alert(1)' }],
      }).ok,
    ).toBe(false);
  });

  it('allows clearing the birthdate', () => {
    const result = validateSettings({ birthdate: '' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.birthdate).toBe('');
  });
});

describe('optional images and plan notes', () => {
  it('accepts cover and proof images with alt text and plan notes', () => {
    const result = validateLifeItem(
      {
        title: 'Swim the channel',
        plan_notes: 'Train first.\n\nThen book a pilot boat.',
        cover_image_key: 'life/2026/12/abc.jpg',
        cover_image_alt: 'Open water at dawn',
        proof_image_key: null,
        proof_image_alt: '',
      },
      false,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.cover_image_alt).toBe('Open water at dawn');
      expect(result.data.plan_notes).toContain('pilot boat');
    }
  });

  it('defaults images to none and rejects bad keys and long alt text', () => {
    const plain = validateLifeItem({ title: 'No image' }, false);
    expect(plain.ok).toBe(true);
    if (plain.ok) {
      expect(plain.data.cover_image_key).toBeNull();
      expect(plain.data.cover_image_alt).toBe('');
    }
    expect(
      validateLifeItem({ title: 'X', cover_image_key: '../secret' }, false).ok,
    ).toBe(false);
    expect(
      validateMilestone(
        { title: 'X', date: '2026-01-01', image_alt: 'a'.repeat(301) },
        false,
      ).ok,
    ).toBe(false);
  });

  it('accepts the Now page image in settings', () => {
    const result = validateSettings({
      now_image_key: 'site/2026/12/desk.jpg',
      now_image_alt: 'My desk',
      hero_image_alt: 'The garden',
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.now_image_alt).toBe('My desk');
    expect(validateSettings({ now_image_key: '/etc/passwd' }).ok).toBe(false);
  });
});

describe('book pages', () => {
  it('computes the percentage from the pages', () => {
    const result = validateBook({ title: 'B', status: 'reading', current_page: 120, total_pages: 300 }, false);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.progress_percent).toBe(40);
  });
  it('keeps the percentage when the pages are empty', () => {
    const result = validateBook({ title: 'B', status: 'reading', progress_percent: 55 }, false);
    expect(result.ok && result.data.progress_percent).toBe(55);
  });
  it('refuses a current page after the last page', () => {
    expect(validateBook({ title: 'B', current_page: 301, total_pages: 300 }, false).ok).toBe(false);
  });
});
