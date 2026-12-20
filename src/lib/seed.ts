/**
 * Demo content.
 *
 * A fresh install seeds clearly labelled sample data for a fictional
 * "Sample Person" so every page, stat and dashboard screen has
 * something to show before the owner writes anything. Forkers edit
 * or replace it all from the dashboard; nothing needs code changes.
 *
 * Every seeded row is marked is_demo = 1. The dashboard can clear
 * demo data in one click (only demo rows and untouched demo settings
 * are removed, the owner's own edits are kept) and can reseed it.
 */
import { newId, nowIso } from './schema';
import { DEFAULT_SETTINGS, DEMO_SETTINGS, getSettings, writeSettings } from './settings';

function dateOffset(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** A date `days` ago, clamped so it stays inside the current year. */
function thisYearDaysAgo(days: number): string {
  const now = new Date();
  const jan1 = Date.UTC(now.getUTCFullYear(), 0, 1);
  const target = Math.max(jan1, now.getTime() - days * 24 * 60 * 60 * 1000);
  return new Date(target).toISOString().slice(0, 10);
}

function sampleSketchSvg(title: string, shapes: string, background: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="${title}">`,
    `<rect width="800" height="600" fill="${background}"/>`,
    shapes,
    `<text x="400" y="548" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-size="30" fill="#171512">${title}</text>`,
    `<text x="400" y="582" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-size="19" fill="#57534A">Sample sketch. Replace it from the dashboard.</text>`,
    `</svg>`,
  ].join('');
}

const DEMO_SKETCHES = [
  {
    key: 'demo/sketch-mountains.svg',
    title: 'Sample sketch: mountains',
    note: 'Demo drawing. Upload your own sketches from the dashboard.',
    drawn_date: dateOffset(-12),
    svg: sampleSketchSvg(
      'Sample sketch: mountains',
      '<path d="M60 460 L280 180 L420 360 L540 220 L740 460 Z" fill="none" stroke="#171512" stroke-width="7" stroke-linejoin="round"/>' +
        '<circle cx="640" cy="130" r="52" fill="none" stroke="#E8501E" stroke-width="7"/>',
      '#FAFAF7',
    ),
  },
  {
    key: 'demo/sketch-cup.svg',
    title: 'Sample sketch: still life',
    note: 'Demo drawing. A cup, because every sketchbook starts with a cup.',
    drawn_date: dateOffset(-30),
    svg: sampleSketchSvg(
      'Sample sketch: still life',
      '<path d="M300 220 h200 v120 a100 90 0 0 1 -200 0 Z" fill="none" stroke="#171512" stroke-width="7"/>' +
        '<path d="M500 250 q90 20 0 90" fill="none" stroke="#171512" stroke-width="7"/>' +
        '<path d="M260 470 h280" stroke="#171512" stroke-width="7" stroke-linecap="round"/>',
      '#E4E7FB',
    ),
  },
  {
    key: 'demo/sketch-hands.svg',
    title: 'Sample sketch: hands',
    note: 'Demo drawing. Hands are hard. That is the point of practising.',
    drawn_date: dateOffset(-55),
    svg: sampleSketchSvg(
      'Sample sketch: hands',
      '<path d="M400 470 V250 M400 250 q-70 -90 -120 -60 q-40 25 10 90 M400 250 q0 -120 55 -120 q50 0 35 110 M400 250 q75 -80 120 -45 q38 30 -15 85" fill="none" stroke="#171512" stroke-width="7" stroke-linecap="round"/>',
      '#FDF0C2',
    ),
  },
];

/**
 * Optional-image demo art: line drawings stored in R2 under demo/,
 * attached to a life item cover, a proof photo, a milestone and the
 * Now page, so forkers can see how optional images look. Clear-demo
 * deletes them with the rows that reference them.
 */
const DEMO_IMAGES = {
  lifeCover: {
    key: 'demo/life-run-cover.svg',
    svg: sampleSketchSvg(
      'Sample image: a road at sunrise',
      '<circle cx="400" cy="300" r="90" fill="none" stroke="#E8501E" stroke-width="7"/>' +
        '<path d="M60 470 H740 M180 470 L360 340 M620 470 L440 340 M400 470 V400" fill="none" stroke="#171512" stroke-width="7" stroke-linecap="round"/>',
      '#FDF0C2',
    ),
  },
  proof: {
    key: 'demo/life-tree-proof.svg',
    svg: sampleSketchSvg(
      'Sample proof photo: the tree, one summer on',
      '<path d="M400 470 V300 M400 360 q-90 -40 -120 -120 M400 330 q90 -50 110 -130" fill="none" stroke="#171512" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="270" cy="210" r="70" fill="none" stroke="#2440D8" stroke-width="7"/>' +
        '<circle cx="520" cy="180" r="80" fill="none" stroke="#2440D8" stroke-width="7"/>' +
        '<path d="M220 470 h360" stroke="#171512" stroke-width="7" stroke-linecap="round"/>',
      '#E4E7FB',
    ),
  },
  milestone: {
    key: 'demo/milestone-door.svg',
    svg: sampleSketchSvg(
      'Sample image: a door, slightly open',
      '<path d="M300 470 V140 h220 v330 M300 470 h260" fill="none" stroke="#171512" stroke-width="7" stroke-linejoin="round"/>' +
        '<path d="M330 470 V180 l150 -25 v315" fill="none" stroke="#E8501E" stroke-width="7" stroke-linejoin="round"/>' +
        '<circle cx="450" cy="330" r="10" fill="#E8501E"/>',
      '#FAFAF7',
    ),
  },
  now: {
    key: 'demo/now-desk.svg',
    svg: sampleSketchSvg(
      'Sample image: a desk with a notebook and a cup',
      '<path d="M140 420 h520 M220 420 v60 M580 420 v60" fill="none" stroke="#171512" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M300 420 v-90 h170 v90 M385 330 v90" fill="none" stroke="#E8501E" stroke-width="7" stroke-linejoin="round"/>' +
        '<path d="M540 420 v-55 h70 v55 M610 380 q45 8 0 38" fill="none" stroke="#171512" stroke-width="7"/>',
      '#FAFAF7',
    ),
  },
};

export interface DemoCounts {
  life_items: number;
  books: number;
  drawings: number;
  milestones: number;
  contact_messages: number;
  demo_mode: boolean;
}

export async function demoCounts(db: D1Database): Promise<DemoCounts> {
  const count = async (table: string) => {
    const row = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE is_demo = 1`)
      .first<{ n: number }>();
    return row?.n ?? 0;
  };
  const settings = await getSettings(db);
  return {
    life_items: await count('life_items'),
    books: await count('books'),
    drawings: await count('drawings'),
    milestones: await count('milestones'),
    contact_messages: await count('contact_messages'),
    demo_mode: settings.demo_mode,
  };
}

export interface SeedResult {
  seeded: boolean;
  counts: DemoCounts;
}

/**
 * Insert demo content. No-op when demo rows already exist, so it is
 * safe to call from setup and from the reseed endpoint.
 */
export async function seedDemo(
  db: D1Database,
  bucket: R2Bucket | undefined,
  options: { settings: boolean },
): Promise<SeedResult> {
  const existing = await demoCounts(db);
  const alreadySeeded =
    existing.life_items +
      existing.books +
      existing.drawings +
      existing.milestones +
      existing.contact_messages >
    0;
  if (alreadySeeded) return { seeded: false, counts: existing };

  const now = nowIso();
  const year = new Date().getUTCFullYear();

  const lifeItems = [
    {
      title: 'Sample dream: run a 10k without stopping',
      horizon: 'this_year',
      status: 'in_progress',
      next_rung: 'Three runs this week, easy pace',
      ladder: [
        { label: 'Run 2k without walking', done: true },
        { label: 'Run 5k without walking', done: true },
        { label: 'Run 8k on a Sunday morning', done: false },
        { label: 'Race day: 10k', done: false },
      ],
      target_date: `${year}-12-31`,
      done_date: null,
      proof_note: '',
      plan_notes:
        'Sample plan notes. Easy pace on weekdays, one longer run at the weekend, ' +
        'and no heroics in the first month. The cover image is a sample too; ' +
        'swap it for your own inspiration photo in the dashboard.',
      cover: true,
      proof: false,
    },
    {
      title: 'Sample dream: fill one whole sketchbook',
      horizon: 'this_year',
      status: 'in_progress',
      next_rung: 'Draw for ten minutes after dinner',
      ladder: [
        { label: 'Buy a sketchbook that fits in a bag', done: true },
        { label: 'First 20 pages', done: true },
        { label: 'Page 50', done: false },
        { label: 'Last page, sign it', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: learn to swim properly',
      horizon: 'next_years',
      status: 'dreaming',
      next_rung: 'Find a pool with adult beginner lessons',
      ladder: [
        { label: 'Float without panicking', done: false },
        { label: 'One full length, any stroke', done: false },
        { label: 'Ten lengths without a break', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: cook one dish really well',
      horizon: 'next_years',
      status: 'dreaming',
      next_rung: 'Pick the dish. Something forgiving.',
      ladder: [
        { label: 'Cook it once, badly', done: false },
        { label: 'Cook it for friends', done: false },
        { label: 'Cook it from memory', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: see the northern lights',
      horizon: 'lifetime',
      status: 'dreaming',
      next_rung: 'Save a little every month in a labelled pot',
      ladder: [
        { label: 'Pick a place and a season', done: false },
        { label: 'Book the trip', done: false },
        { label: 'Stand in the cold and look up', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: plant a tree and watch it grow',
      horizon: 'lifetime',
      status: 'done',
      next_rung: '',
      ladder: [
        { label: 'Choose a spot with morning sun', done: true },
        { label: 'Plant it', done: true },
        { label: 'Water it through the first summer', done: true },
      ],
      target_date: null,
      done_date: thisYearDaysAgo(90),
      proof_note:
        'Sample proof note. It survived the summer and put out new leaves. ' +
        'Replace this with a real story and a photo from the dashboard.',
      plan_notes: '',
      cover: false,
      proof: true,
    },
  ];

  if (bucket) {
    for (const image of Object.values(DEMO_IMAGES)) {
      await bucket.put(image.key, image.svg, {
        httpMetadata: { contentType: 'image/svg+xml' },
      });
    }
  }

  for (const [index, item] of lifeItems.entries()) {
    const cover = 'cover' in item && item.cover && bucket ? DEMO_IMAGES.lifeCover.key : null;
    const proof = 'proof' in item && item.proof && bucket ? DEMO_IMAGES.proof.key : null;
    await db
      .prepare(
        `INSERT INTO life_items
           (id, title, horizon, status, next_rung, ladder, target_date, done_date,
            proof_note, plan_notes, cover_image_key, cover_image_alt,
            proof_image_key, proof_image_alt, sort_order, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .bind(
        newId(),
        item.title,
        item.horizon,
        item.status,
        item.next_rung,
        JSON.stringify(item.ladder),
        item.target_date,
        item.done_date,
        item.proof_note,
        'plan_notes' in item ? item.plan_notes : '',
        cover,
        cover ? 'Sample line drawing of a road running toward a sunrise' : '',
        proof,
        proof ? 'Sample line drawing of a young tree with two round canopies' : '',
        index,
        now,
        now,
      )
      .run();
  }

  const books = [
    {
      title: 'Sample Book: The Art of Paying Attention',
      author: 'A. Example',
      status: 'reading',
      progress_percent: 42,
      rating: null,
      note: 'Demo entry. Halfway through and underlining everything.',
      favourite: 0,
      started_at: dateOffset(-18),
      finished_at: null,
    },
    {
      title: 'Sample Book: A Field Guide to Ordinary Days',
      author: 'B. Placeholder',
      status: 'finished',
      progress_percent: 100,
      rating: 5,
      note: 'Demo entry. The kind of book that makes a Tuesday feel deliberate.',
      favourite: 1,
      started_at: thisYearDaysAgo(80),
      finished_at: thisYearDaysAgo(45),
    },
    {
      title: 'Sample Book: Letters I Never Sent',
      author: 'C. Demo',
      status: 'finished',
      progress_percent: 100,
      rating: 4,
      note: 'Demo entry. Short, strange, stayed with me.',
      favourite: 1,
      started_at: thisYearDaysAgo(150),
      finished_at: thisYearDaysAgo(120),
    },
    {
      title: 'Sample Book: How Maps Lie',
      author: 'D. Sample',
      status: 'want',
      progress_percent: 0,
      rating: null,
      note: 'Demo entry. On the list since someone mentioned it at dinner.',
      favourite: 0,
      started_at: null,
      finished_at: null,
    },
  ];

  for (const [index, book] of books.entries()) {
    await db
      .prepare(
        `INSERT INTO books
           (id, title, author, status, progress_percent, rating, note, favourite,
            started_at, finished_at, cover_image_key, cover_image_alt, sort_order, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, '', ?, 1, ?, ?)`,
      )
      .bind(
        newId(),
        book.title,
        book.author,
        book.status,
        book.progress_percent,
        book.rating,
        book.note,
        book.favourite,
        book.started_at,
        book.finished_at,
        index,
        now,
        now,
      )
      .run();
  }

  for (const [index, sketch] of DEMO_SKETCHES.entries()) {
    let imageKey: string | null = null;
    if (bucket) {
      await bucket.put(sketch.key, sketch.svg, {
        httpMetadata: { contentType: 'image/svg+xml' },
      });
      imageKey = sketch.key;
    }
    await db
      .prepare(
        `INSERT INTO drawings
           (id, title, note, image_key, image_alt, drawn_date, sort_order, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .bind(newId(), sketch.title, sketch.note, imageKey, sketch.title, sketch.drawn_date, index, now, now)
      .run();
  }

  const milestones = [
    {
      title: 'Sample milestone: this website went live',
      note: 'Demo entry. The day the corner of the internet got a door.',
      date: dateOffset(-7),
      category: 'site',
      image: true,
    },
    {
      title: 'Sample milestone: first sketchbook page',
      note: 'Demo entry. Ugly, honest, done.',
      date: dateOffset(-60),
      category: 'drawing',
    },
    {
      title: 'Sample milestone: planted the tree',
      note: 'Demo entry. See the life list for the proof note.',
      date: thisYearDaysAgo(90),
      category: 'life',
    },
  ];

  for (const [index, milestone] of milestones.entries()) {
    const imageKey =
      'image' in milestone && milestone.image && bucket ? DEMO_IMAGES.milestone.key : null;
    await db
      .prepare(
        `INSERT INTO milestones
           (id, title, note, date, category, image_key, image_alt, sort_order, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .bind(
        newId(),
        milestone.title,
        milestone.note,
        milestone.date,
        milestone.category,
        imageKey,
        imageKey ? 'Sample line drawing of a door standing slightly open' : '',
        index,
        now,
        now,
      )
      .run();
  }

  // One clearly dummy inbox message, so forkers can see how the
  // contact inbox works before a real visitor writes. Clear-demo
  // removes it with the rest of the sample data.
  await db
    .prepare(
      `INSERT INTO contact_messages
         (id, name, email, subject, message, status, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'unread', 1, ?, ?)`,
    )
    .bind(
      newId(),
      'Sample Sender',
      'sample-sender@example.com',
      'Sample message: hello from the demo inbox',
      'This is a dummy contact message, seeded so you can see the inbox before ' +
        'anyone real writes to you. Open it, mark it read, archive it, try the ' +
        'reply button, then clear demo data and it goes away with the rest of ' +
        'the sample content. Real messages from the contact page land here too.',
      now,
      now,
    )
    .run();

  if (options.settings) {
    // Without R2 the demo Now image was never uploaded; do not point at it.
    await writeSettings(
      db,
      bucket ? DEMO_SETTINGS : { ...DEMO_SETTINGS, now_image_key: '' },
      true,
    );
  }

  return { seeded: true, counts: await demoCounts(db) };
}

/**
 * Remove demo content. Only rows marked is_demo are deleted, plus
 * settings that are still untouched demo values (reset to defaults).
 * Anything the owner created or edited stays.
 */
export async function clearDemo(
  db: D1Database,
  bucket: R2Bucket | undefined,
): Promise<DemoCounts> {
  if (bucket) {
    const { results } = await db
      .prepare(
        `SELECT image_key AS key FROM drawings WHERE is_demo = 1 AND image_key IS NOT NULL
         UNION SELECT proof_image_key FROM life_items WHERE is_demo = 1 AND proof_image_key IS NOT NULL
         UNION SELECT cover_image_key FROM life_items WHERE is_demo = 1 AND cover_image_key IS NOT NULL
         UNION SELECT value FROM settings WHERE is_demo = 1 AND key IN ('now_image_key', 'hero_image_key', 'avatar_image_key') AND value <> ''
         UNION SELECT cover_image_key FROM books WHERE is_demo = 1 AND cover_image_key IS NOT NULL
         UNION SELECT image_key FROM milestones WHERE is_demo = 1 AND image_key IS NOT NULL`,
      )
      .all<{ key: string }>();
    for (const row of results) {
      await bucket.delete(row.key).catch(() => undefined);
    }
  }

  for (const table of [
    'life_items',
    'books',
    'drawings',
    'milestones',
    'contact_messages',
  ]) {
    await db.prepare(`DELETE FROM ${table} WHERE is_demo = 1`).run();
  }

  // Reset settings that still hold demo values; keep owner edits.
  const current = await getSettings(db);
  const { results: demoSettings } = await db
    .prepare(`SELECT key FROM settings WHERE is_demo = 1`)
    .all<{ key: string }>();
  const reset = { ...current, demo_mode: false };
  for (const row of demoSettings) {
    if (row.key === 'social_links') reset.social_links = DEFAULT_SETTINGS.social_links;
    else if (row.key === 'contact_form_enabled') {
      reset.contact_form_enabled = DEFAULT_SETTINGS.contact_form_enabled;
    }
    else if (row.key in DEFAULT_SETTINGS && row.key !== 'demo_mode') {
      (reset as Record<string, unknown>)[row.key] =
        DEFAULT_SETTINGS[row.key as keyof typeof DEFAULT_SETTINGS];
    }
  }
  await writeSettings(db, reset, false);

  return demoCounts(db);
}
