/**
 * Demo content.
 *
 * A new installation adds sample data for a fictional person.
 * Labels identify the sample data. Each page and dashboard
 * screen shows content before the owner adds content. A person
 * with a copy of the code can edit all sample data in the
 * dashboard. Code changes are not necessary.
 *
 * Each sample row has is_demo = 1. The dashboard can remove the
 * demo data with 1 action. The action removes demo rows and
 * unchanged demo settings only. The action keeps owner edits.
 * The dashboard can add the demo data again.
 */
import { referencedMediaKeys } from './media-usage';
import { newId, nowIso } from './schema';
import { DEFAULT_SETTINGS, DEMO_SETTINGS, getSettings, writeSettings } from './settings';

function dateOffset(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Get a date in the current year. The date is the given number of days in the past. */
function thisYearDaysAgo(days: number): string {
  const now = new Date();
  const jan1 = Date.UTC(now.getUTCFullYear(), 0, 1);
  const target = Math.max(jan1, now.getTime() - days * 24 * 60 * 60 * 1000);
  return new Date(target).toISOString().slice(0, 10);
}

/**
 * Colours for the sample images.
 *
 * The sample images are generated SVG assets. An asset file
 * cannot use CSS variables. The values match the light theme
 * tokens in global.css: --background, --surface, --text, --text-soft,
 * --accent, --cobalt, --warning-soft, and --raised. A token
 * change needs a change in this list too.
 */
export const SAMPLE_PALETTE = {
  paper: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#14204F',
  ink2: '#33407A',
  accent: '#B92256',
  done: '#2F55B8',
  sampleSoft: '#FFEBC2',
  doneSoft: '#DCE7F8',
} as const;

function sampleSketchSvg(title: string, shapes: string, background: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="${title}">`,
    `<rect width="800" height="600" fill="${background}"/>`,
    shapes,
    `<text x="400" y="548" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="${SAMPLE_PALETTE.ink}">${title}</text>`,
    `<text x="400" y="582" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="19" fill="${SAMPLE_PALETTE.ink2}">Sample sketch. Replace the sketch in the dashboard.</text>`,
    `</svg>`,
  ].join('');
}

/**
 * Sample sketches with dates.
 *
 * The function computes each date at call time. Do not move
 * the dates to module level. Workers give module scope code
 * an epoch clock. Module level dates show 1969.
 */
export function demoSketches() {
  const ink = SAMPLE_PALETTE.ink;
  return [
    {
      key: 'demo/sketch-mountains.svg',
      title: 'Sample sketch: mountains',
      note: 'Demo drawing. Upload your sketches in the dashboard.',
      drawn_date: dateOffset(-12),
      svg: sampleSketchSvg(
        'Sample sketch: mountains',
        `<path d="M60 460 L280 180 L420 360 L540 220 L740 460 Z" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>` +
          `<circle cx="640" cy="130" r="52" fill="none" stroke="${SAMPLE_PALETTE.accent}" stroke-width="7"/>`,
        SAMPLE_PALETTE.surface,
      ),
    },
    {
      key: 'demo/sketch-cup.svg',
      title: 'Sample sketch: still life',
      note: 'Demo drawing. The image shows a cup.',
      drawn_date: dateOffset(-30),
      svg: sampleSketchSvg(
        'Sample sketch: still life',
        `<path d="M300 220 h200 v120 a100 90 0 0 1 -200 0 Z" fill="none" stroke="${ink}" stroke-width="7"/>` +
          `<path d="M500 250 q90 20 0 90" fill="none" stroke="${ink}" stroke-width="7"/>` +
          `<path d="M260 470 h280" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
        SAMPLE_PALETTE.doneSoft,
      ),
    },
    {
      key: 'demo/sketch-hands.svg',
      title: 'Sample sketch: hands',
      note: 'Demo drawing. The image shows hands.',
      drawn_date: dateOffset(-55),
      svg: sampleSketchSvg(
        'Sample sketch: hands',
        `<path d="M400 470 V250 M400 250 q-70 -90 -120 -60 q-40 25 10 90 M400 250 q0 -120 55 -120 q50 0 35 110 M400 250 q75 -80 120 -45 q38 30 -15 85" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
        SAMPLE_PALETTE.sampleSoft,
      ),
    },
  ];
}

/**
 * Demo images for optional image fields. R2 stores the line
 * drawings in the demo folder. The images are for a life item
 * cover, a proof image, a milestone, and the Now page. A person
 * with a copy of the code can see the image layout. The
 * remove-demo action deletes the images with the related rows.
 */
export function demoImages() {
  const ink = SAMPLE_PALETTE.ink;
  const accent = SAMPLE_PALETTE.accent;
  return {
    lifeCover: {
      key: 'demo/life-run-cover.svg',
      svg: sampleSketchSvg(
        'Sample image: a road at sunrise',
        `<circle cx="400" cy="300" r="90" fill="none" stroke="${accent}" stroke-width="7"/>` +
          `<path d="M60 470 H740 M180 470 L360 340 M620 470 L440 340 M400 470 V400" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
        SAMPLE_PALETTE.sampleSoft,
      ),
    },
    proof: {
      key: 'demo/life-tree-proof.svg',
      svg: sampleSketchSvg(
        'Sample proof image: a tree in summer',
        `<path d="M400 470 V300 M400 360 q-90 -40 -120 -120 M400 330 q90 -50 110 -130" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>` +
          `<circle cx="270" cy="210" r="70" fill="none" stroke="${SAMPLE_PALETTE.done}" stroke-width="7"/>` +
          `<circle cx="520" cy="180" r="80" fill="none" stroke="${SAMPLE_PALETTE.done}" stroke-width="7"/>` +
          `<path d="M220 470 h360" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
        SAMPLE_PALETTE.doneSoft,
      ),
    },
    milestone: {
      key: 'demo/milestone-door.svg',
      svg: sampleSketchSvg(
        'Sample image: a partly open door',
        `<path d="M300 470 V140 h220 v330 M300 470 h260" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>` +
          `<path d="M330 470 V180 l150 -25 v315" fill="none" stroke="${accent}" stroke-width="7" stroke-linejoin="round"/>` +
          `<circle cx="450" cy="330" r="10" fill="${accent}"/>`,
        SAMPLE_PALETTE.surface,
      ),
    },
    now: {
      key: 'demo/now-desk.svg',
      svg: sampleSketchSvg(
        'Sample image: a desk with a notebook and a cup',
        `<path d="M140 420 h520 M220 420 v60 M580 420 v60" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="M300 420 v-90 h170 v90 M385 330 v90" fill="none" stroke="${accent}" stroke-width="7" stroke-linejoin="round"/>` +
          `<path d="M540 420 v-55 h70 v55 M610 380 q45 8 0 38" fill="none" stroke="${ink}" stroke-width="7"/>`,
        SAMPLE_PALETTE.surface,
      ),
    },
  };
}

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
 * Add demo content. If demo rows exist, do no action. Setup and
 * the reseed endpoint can call this function.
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
  const sketches = demoSketches();
  const images = demoImages();

  const lifeItems = [
    {
      title: 'Sample dream: run 10 km without a stop',
      horizon: 'this_year',
      status: 'in_progress',
      next_rung: 'Do 3 runs this week at an easy speed',
      ladder: [
        { label: 'Run 2 km without a walk', done: true },
        { label: 'Run 5 km without a walk', done: true },
        { label: 'Run 8 km on Sunday morning', done: false },
        { label: 'Race day: run 10 km', done: false },
      ],
      target_date: `${year}-12-31`,
      done_date: null,
      proof_note: '',
      plan_notes:
        'Sample plan notes. Run at an easy speed on weekdays. ' +
        'Do 1 long run at the weekend. Do not run too fast in the first month. ' +
        'The cover image is also a sample. Replace the cover image in the dashboard.',
      cover: true,
      proof: false,
    },
    {
      title: 'Sample dream: complete 1 sketchbook',
      horizon: 'this_year',
      status: 'in_progress',
      next_rung: 'Draw for 10 minutes after dinner',
      ladder: [
        { label: 'Buy a small sketchbook for a bag', done: true },
        { label: 'Complete the first 20 pages', done: true },
        { label: 'Complete page 50', done: false },
        { label: 'Sign the last page', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: learn to swim',
      horizon: 'next_years',
      status: 'dreaming',
      next_rung: 'Find a pool with lessons for adult beginners',
      ladder: [
        { label: 'Float without fear', done: false },
        { label: 'Swim 1 full length with any stroke', done: false },
        { label: 'Swim 10 lengths without a break', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: cook 1 dish well',
      horizon: 'next_years',
      status: 'dreaming',
      next_rung: 'Select a simple dish.',
      ladder: [
        { label: 'Cook the dish 1 time', done: false },
        { label: 'Cook the dish for friends', done: false },
        { label: 'Cook the dish from memory', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: see the northern lights',
      horizon: 'lifetime',
      status: 'dreaming',
      next_rung: 'Save a small amount each month.',
      ladder: [
        { label: 'Select a place and a season', done: false },
        { label: 'Book the trip', done: false },
        { label: 'Look at the sky at night', done: false },
      ],
      target_date: null,
      done_date: null,
      proof_note: '',
    },
    {
      title: 'Sample dream: plant a tree',
      horizon: 'lifetime',
      status: 'done',
      next_rung: '',
      ladder: [
        { label: 'Select a place with morning sun', done: true },
        { label: 'Plant the tree', done: true },
        { label: 'Give water to the tree in the first summer', done: true },
      ],
      target_date: null,
      done_date: thisYearDaysAgo(90),
      proof_note:
        'Sample proof note. The tree is alive after the summer. ' +
        'The tree has new leaves. Replace the note and image in the dashboard.',
      plan_notes: '',
      cover: false,
      proof: true,
    },
  ];

  if (bucket) {
    for (const image of Object.values(images)) {
      await bucket.put(image.key, image.svg, {
        httpMetadata: { contentType: 'image/svg+xml' },
      });
    }
  }

  for (const [index, item] of lifeItems.entries()) {
    const cover = 'cover' in item && item.cover && bucket ? images.lifeCover.key : null;
    const proof = 'proof' in item && item.proof && bucket ? images.proof.key : null;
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
        cover ? 'Sample line drawing of a road and a sunrise' : '',
        proof,
        proof ? 'Sample line drawing of a young tree' : '',
        index,
        now,
        now,
      )
      .run();
  }

  const books = [
    {
      title: 'Sample Book: How to Pay Attention',
      author: 'A. Example',
      status: 'reading',
      progress_percent: 42,
      rating: null,
      note: 'Demo entry. The book is 42 percent complete. Many lines have marks.',
      favourite: 0,
      started_at: dateOffset(-18),
      finished_at: null,
    },
    {
      title: 'Sample Book: A Guide to Normal Days',
      author: 'B. Placeholder',
      status: 'finished',
      progress_percent: 100,
      rating: 5,
      note: 'Demo entry. The book makes a normal day feel important.',
      favourite: 1,
      started_at: thisYearDaysAgo(80),
      finished_at: thisYearDaysAgo(45),
    },
    {
      title: 'Sample Book: Unsent Letters',
      author: 'C. Demo',
      status: 'finished',
      progress_percent: 100,
      rating: 4,
      note: 'Demo entry. The book is short and different. I remember the story.',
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
      note: 'Demo entry. A person spoke about the book at dinner.',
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

  for (const [index, sketch] of sketches.entries()) {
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
      title: 'Sample milestone: this website is online',
      note: 'Demo entry. The website is now public.',
      date: dateOffset(-7),
      category: 'site',
      image: true,
    },
    {
      title: 'Sample milestone: first sketchbook page',
      note: 'Demo entry. The first page is complete.',
      date: dateOffset(-60),
      category: 'drawing',
    },
    {
      title: 'Sample milestone: planted the tree',
      note: 'Demo entry. Read the proof note in the life list.',
      date: thisYearDaysAgo(90),
      category: 'life',
    },
  ];

  for (const [index, milestone] of milestones.entries()) {
    const imageKey =
      'image' in milestone && milestone.image && bucket ? images.milestone.key : null;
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
        imageKey ? 'Sample line drawing of a partly open door' : '',
        index,
        now,
        now,
      )
      .run();
  }

  // Add 1 sample inbox message. A person with a copy of the
  // code can see the contact inbox before a real visitor sends
  // a message. The remove-demo action deletes the message with
  // the other sample data.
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
      'This is a sample contact message. The message shows the inbox before a ' +
        'real visitor sends a message. Open the message. Mark the message as read. ' +
        'Archive the message. Use the reply button.\n\n' +
        'Then remove the demo data. The sample message will also be removed. ' +
        'Real messages from the contact page also show here.',
      now,
      now,
    )
    .run();

  if (options.settings) {
    // Without R2, do not use the demo Now image. R2 has no copy of the image.
    await writeSettings(
      db,
      bucket ? DEMO_SETTINGS : { ...DEMO_SETTINGS, now_image_key: '' },
      true,
    );
  }

  return { seeded: true, counts: await demoCounts(db) };
}

/**
 * Remove demo content. Delete rows with is_demo only. Reset
 * unchanged demo settings to the default values. Keep all
 * content from the owner.
 */
export async function clearDemo(
  db: D1Database,
  bucket: R2Bucket | undefined,
): Promise<DemoCounts> {
  const keys = new Set<string>();
  if (bucket) {
    // D1 limits the terms in 1 compound SELECT.
    // A UNION of 6 selects fails on D1 with a server error.
    // Run 1 select for each table. Remove duplicate keys here.
    const keyQueries = [
      `SELECT image_key AS key FROM drawings WHERE is_demo = 1 AND image_key IS NOT NULL`,
      `SELECT proof_image_key AS key FROM life_items WHERE is_demo = 1 AND proof_image_key IS NOT NULL`,
      `SELECT cover_image_key AS key FROM life_items WHERE is_demo = 1 AND cover_image_key IS NOT NULL`,
      `SELECT value AS key FROM settings WHERE is_demo = 1 AND key IN ('now_image_key', 'hero_image_key', 'avatar_image_key') AND value <> ''`,
      `SELECT cover_image_key AS key FROM books WHERE is_demo = 1 AND cover_image_key IS NOT NULL`,
      `SELECT image_key AS key FROM milestones WHERE is_demo = 1 AND image_key IS NOT NULL`,
    ];
    for (const sql of keyQueries) {
      const { results } = await db.prepare(sql).all<{ key: string }>();
      for (const row of results) keys.add(row.key);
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

  // Reset settings with demo values. Keep owner edits.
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

  // An entry that the owner edited stays, and so does its sample image.
  if (bucket && keys.size) {
    const used = await referencedMediaKeys(db);
    for (const key of keys) {
      if (!used.has(key)) await bucket.delete(key).catch(() => undefined);
    }
  }

  return demoCounts(db);
}
