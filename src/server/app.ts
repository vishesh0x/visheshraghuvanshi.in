/**
 * Astro mounts the Hono JSON API at /api/*.
 * Read API.md for the full contract. The app receives the bindings
 * in the Hono env object. Tests use a fake D1 database and fake R2.
 */
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import {
  PENDING_LOGIN_COOKIE,
  PENDING_LOGIN_MAX_ATTEMPTS,
  SESSION_COOKIE,
  checkAdminPassword,
  consumeRecoveryCode,
  createAdmin,
  createPendingLogin,
  createSession,
  deleteRecoveryCodes,
  destroyAllSessions,
  destroyPendingLogin,
  destroySession,
  getAdmin,
  getAdminByEmail,
  getPendingLogin,
  getSession,
  pendingLoginCookieOptions,
  recordPendingLoginFailure,
  recoveryCodesRemaining,
  replaceRecoveryCodes,
  sessionCookieOptions,
  setAdminPassword,
  totpEnabled,
  type AdminUser,
  type SessionInfo,
} from '../lib/auth';
import {
  isValidEmail,
  normaliseEmail,
  passwordProblem,
  sha256Hex,
  timingSafeEqual,
} from '../lib/crypto';
import {
  MAX_UPLOAD_BYTES,
  UPLOAD_FOLDERS,
  isSupportedImageType,
  makeImageKey,
  mediaUrl,
  sniffImageProblem,
  type UploadFolder,
} from '../lib/images';
import {
  checkContactRateLimit,
  checkLoginRateLimit,
  recordContactAttempt,
  recordLoginAttempt,
} from '../lib/ratelimit';
import { ensureSchema, newId, nowIso } from '../lib/schema';
import {
  formatSecret,
  generateTotpSecret,
  looksLikeRecoveryCode,
  otpauthUrl,
  protectSecret,
  unprotectSecret,
  verifyTotp,
} from '../lib/totp';
import { clearDemo, demoCounts, seedDemo } from '../lib/seed';
import { turnstileStatus, verifyTurnstile } from '../lib/turnstile';
import { getSettings, updateSettings } from '../lib/settings';
import type {
  AppEnv,
  Book,
  ContactMessage,
  Drawing,
  LadderStep,
  LifeItem,
  Milestone,
} from '../lib/types';
import {
  CONTACT_MAX_LINKS,
  countLinks,
  validateBook,
  validateContact,
  validateContactStatus,
  validateDrawing,
  validateLifeItem,
  validateMilestone,
  validateSettings,
  type Validation,
} from '../lib/validation';

type Variables = { session: SessionInfo };
export type ApiContext = Context<{ Bindings: AppEnv; Variables: Variables }>;

export const app = new Hono<{ Bindings: AppEnv; Variables: Variables }>();

function fail(
  c: ApiContext,
  status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 500 | 503,
  code: string,
  message: string,
  details?: string[],
) {
  return c.json({ error: { code, message, ...(details ? { details } : {}) } }, status);
}

function clientIp(c: ApiContext): string {
  return (
    c.req.header('cf-connecting-ip') ??
    c.req.header('x-forwarded-for')?.split(',')[0].trim() ??
    ''
  );
}

async function readJson(c: ApiContext): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

// Each request checks the schema. A new D1 database from the
// Cloudflare dashboard needs no manual schema step.
app.use('*', async (c, next) => {
  if (!c.env.DB) {
    return fail(c, 503, 'db_missing', 'Configure the D1 binding DB.');
  }
  await ensureSchema(c.env.DB);
  await next();
});

// The SameSite=Lax cookie gives CSRF protection. This check adds
// protection. A request that changes data must use the same origin.
// The request body must use JSON. An upload uses multipart data.
app.use('*', async (c, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
    const origin = c.req.header('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== new URL(c.req.url).host) {
          return fail(c, 403, 'bad_origin', 'The server rejects requests from other origins.');
        }
      } catch {
        return fail(c, 403, 'bad_origin', 'The server rejects requests from other origins.');
      }
    }
    const contentType = c.req.header('content-type') ?? '';
    const isUpload = new URL(c.req.url).pathname.endsWith('/admin/upload');
    if (!isUpload && c.req.method !== 'DELETE' && !contentType.includes('application/json')) {
      return fail(c, 415, 'bad_content_type', 'Send the request body in JSON format.');
    }
  }
  await next();
});

app.onError((err, c) => {
  console.error('[api] The server has an error:', err);
  return fail(c, 500, 'internal', 'The server has an error. Try again.');
});

app.notFound((c) => fail(c, 404, 'not_found', 'The endpoint does not exist.'));

// ------------------------------------------------------------------
// Row mapping
// ------------------------------------------------------------------

type Row = Record<string, unknown>;

function parseLadder(value: unknown): LadderStep[] {
  try {
    const parsed: unknown = JSON.parse(String(value ?? '[]'));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (step): step is LadderStep =>
          typeof step === 'object' &&
          step !== null &&
          typeof (step as LadderStep).label === 'string',
      )
      .map((step) => ({ label: step.label, done: step.done === true }));
  } catch {
    return [];
  }
}

const mapLifeItem = (row: Row): LifeItem => ({
  id: String(row.id),
  title: String(row.title),
  horizon: row.horizon as LifeItem['horizon'],
  status: row.status as LifeItem['status'],
  next_rung: String(row.next_rung ?? ''),
  ladder: parseLadder(row.ladder),
  target_date: (row.target_date as string | null) ?? null,
  done_date: (row.done_date as string | null) ?? null,
  proof_note: String(row.proof_note ?? ''),
  plan_notes: String(row.plan_notes ?? ''),
  cover_image_key: (row.cover_image_key as string | null) ?? null,
  cover_image_url: mediaUrl(row.cover_image_key as string | null),
  cover_image_alt: String(row.cover_image_alt ?? ''),
  proof_image_key: (row.proof_image_key as string | null) ?? null,
  proof_image_url: mediaUrl(row.proof_image_key as string | null),
  proof_image_alt: String(row.proof_image_alt ?? ''),
  sort_order: Number(row.sort_order ?? 0),
  is_demo: row.is_demo === 1,
  created_at: String(row.created_at),
  updated_at: String(row.updated_at),
});

const mapBook = (row: Row): Book => ({
  id: String(row.id),
  title: String(row.title),
  author: String(row.author ?? ''),
  status: row.status as Book['status'],
  progress_percent: Number(row.progress_percent ?? 0),
  rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
  note: String(row.note ?? ''),
  favourite: row.favourite === 1,
  started_at: (row.started_at as string | null) ?? null,
  finished_at: (row.finished_at as string | null) ?? null,
  cover_image_key: (row.cover_image_key as string | null) ?? null,
  cover_image_url: mediaUrl(row.cover_image_key as string | null),
  cover_image_alt: String(row.cover_image_alt ?? ''),
  sort_order: Number(row.sort_order ?? 0),
  is_demo: row.is_demo === 1,
  created_at: String(row.created_at),
  updated_at: String(row.updated_at),
});

const mapDrawing = (row: Row): Drawing => ({
  id: String(row.id),
  title: String(row.title ?? ''),
  note: String(row.note ?? ''),
  image_key: (row.image_key as string | null) ?? null,
  image_url: mediaUrl(row.image_key as string | null),
  image_alt: String(row.image_alt ?? ''),
  drawn_date: (row.drawn_date as string | null) ?? null,
  sort_order: Number(row.sort_order ?? 0),
  is_demo: row.is_demo === 1,
  created_at: String(row.created_at),
  updated_at: String(row.updated_at),
});

const mapMilestone = (row: Row): Milestone => ({
  id: String(row.id),
  title: String(row.title),
  note: String(row.note ?? ''),
  date: String(row.date),
  category: String(row.category ?? ''),
  image_key: (row.image_key as string | null) ?? null,
  image_url: mediaUrl(row.image_key as string | null),
  image_alt: String(row.image_alt ?? ''),
  sort_order: Number(row.sort_order ?? 0),
  is_demo: row.is_demo === 1,
  created_at: String(row.created_at),
  updated_at: String(row.updated_at),
});

const mapContactMessage = (row: Row): ContactMessage => ({
  id: String(row.id),
  name: String(row.name ?? ''),
  email: String(row.email ?? ''),
  subject: String(row.subject ?? ''),
  message: String(row.message ?? ''),
  status: row.status as ContactMessage['status'],
  is_demo: row.is_demo === 1,
  created_at: String(row.created_at),
  updated_at: String(row.updated_at),
});

export interface InboxCounts {
  unread: number;
  read: number;
  archived: number;
  total: number;
}

async function inboxCounts(db: D1Database): Promise<InboxCounts> {
  const { results } = await db
    .prepare(
      `SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status`,
    )
    .all<{ status: string; n: number }>();
  const counts: InboxCounts = { unread: 0, read: 0, archived: 0, total: 0 };
  for (const row of results) {
    if (row.status === 'unread' || row.status === 'read' || row.status === 'archived') {
      counts[row.status] = row.n;
    }
    counts.total += row.n;
  }
  return counts;
}

async function listRows(
  c: ApiContext,
  sql: string,
  binds: unknown[] = [],
): Promise<Row[]> {
  const { results } = await c.env.DB.prepare(sql)
    .bind(...binds)
    .all<Row>();
  return results;
}

async function getRow(
  c: ApiContext,
  table: string,
  id: string,
): Promise<Row | null> {
  return c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`)
    .bind(id)
    .first<Row>();
}

// ------------------------------------------------------------------
// Public endpoints
// ------------------------------------------------------------------

app.get('/health', (c) => c.json({ ok: true, service: 'personal-site-api' }));

app.get('/settings', async (c) =>
  c.json({
    settings: await getSettings(c.env.DB),
    // The response has public widget data only. The secret stays on the Worker.
    turnstile: turnstileStatus(c.env),
  }),
);

app.get('/life-items', async (c) => {
  const horizon = c.req.query('horizon');
  const status = c.req.query('status');
  const where: string[] = [];
  const binds: string[] = [];
  if (horizon) {
    where.push('horizon = ?');
    binds.push(horizon);
  }
  if (status) {
    where.push('status = ?');
    binds.push(status);
  }
  const rows = await listRows(
    c,
    `SELECT * FROM life_items ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY sort_order ASC, created_at ASC`,
    binds,
  );
  return c.json({ items: rows.map(mapLifeItem) });
});

app.get('/books', async (c) => {
  const status = c.req.query('status');
  const favourite = c.req.query('favourite');
  const where: string[] = [];
  const binds: string[] = [];
  if (status) {
    where.push('status = ?');
    binds.push(status);
  }
  if (favourite === '1' || favourite === 'true') where.push('favourite = 1');
  const rows = await listRows(
    c,
    `SELECT * FROM books ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY sort_order ASC, created_at ASC`,
    binds,
  );
  return c.json({ items: rows.map(mapBook) });
});

app.get('/drawings', async (c) => {
  const rows = await listRows(
    c,
    `SELECT * FROM drawings ORDER BY drawn_date DESC, sort_order ASC, created_at DESC`,
  );
  return c.json({ items: rows.map(mapDrawing) });
});

app.get('/milestones', async (c) => {
  const rows = await listRows(
    c,
    `SELECT * FROM milestones ORDER BY date DESC, sort_order ASC, created_at DESC`,
  );
  return c.json({ items: rows.map(mapMilestone) });
});

// The detail pages use these endpoints for 1 item. A missing item gives a 404 error.
const DETAIL_ENDPOINTS = [
  { path: 'life-items', table: 'life_items', map: mapLifeItem },
  { path: 'books', table: 'books', map: mapBook },
  { path: 'drawings', table: 'drawings', map: mapDrawing },
  { path: 'milestones', table: 'milestones', map: mapMilestone },
] as const;
for (const endpoint of DETAIL_ENDPOINTS) {
  app.get(`/${endpoint.path}/:id`, async (c) => {
    const row = await getRow(c, endpoint.table, c.req.param('id'));
    if (!row) return fail(c, 404, 'not_found', 'The item does not exist.');
    return c.json({ item: endpoint.map(row) });
  });
}

export interface SiteStats {
  books_finished_this_year: number;
  books_finished_total: number;
  books_reading: number;
  books_total: number;
  dreams_done: number;
  dreams_total: number;
  dreams_in_progress: number;
  drawings_count: number;
  milestones_count: number;
  demo_mode: boolean;
}

async function computeStats(c: ApiContext): Promise<SiteStats> {
  const year = String(new Date().getUTCFullYear());
  const one = async (sql: string, binds: unknown[] = []) => {
    const row = await c.env.DB.prepare(sql)
      .bind(...binds)
      .first<{ n: number }>();
    return row?.n ?? 0;
  };
  const settings = await getSettings(c.env.DB);
  return {
    books_finished_this_year: await one(
      `SELECT COUNT(*) AS n FROM books WHERE status = 'finished' AND finished_at LIKE ?`,
      [`${year}-%`],
    ),
    books_finished_total: await one(
      `SELECT COUNT(*) AS n FROM books WHERE status = 'finished'`,
    ),
    books_reading: await one(`SELECT COUNT(*) AS n FROM books WHERE status = 'reading'`),
    books_total: await one(`SELECT COUNT(*) AS n FROM books`),
    dreams_done: await one(`SELECT COUNT(*) AS n FROM life_items WHERE status = 'done'`),
    dreams_total: await one(`SELECT COUNT(*) AS n FROM life_items`),
    dreams_in_progress: await one(
      `SELECT COUNT(*) AS n FROM life_items WHERE status = 'in_progress'`,
    ),
    drawings_count: await one(`SELECT COUNT(*) AS n FROM drawings`),
    milestones_count: await one(`SELECT COUNT(*) AS n FROM milestones`),
    demo_mode: settings.demo_mode,
  };
}

app.get('/stats', async (c) => c.json({ stats: await computeStats(c) }));

/** The home page uses 1 call for the settings, the stats, and the new entries. */
app.get('/home', async (c) => {
  const [settings, stats, life, books, drawings, milestones] = await Promise.all([
    getSettings(c.env.DB),
    computeStats(c),
    listRows(c, `SELECT * FROM life_items ORDER BY sort_order ASC, created_at ASC`),
    listRows(c, `SELECT * FROM books ORDER BY sort_order ASC, created_at ASC`),
    listRows(
      c,
      `SELECT * FROM drawings ORDER BY drawn_date DESC, created_at DESC LIMIT 6`,
    ),
    listRows(c, `SELECT * FROM milestones ORDER BY date DESC LIMIT 6`),
  ]);
  return c.json({
    settings,
    stats,
    life_items: life.map(mapLifeItem),
    books: books.map(mapBook),
    drawings: drawings.map(mapDrawing),
    milestones: milestones.map(mapMilestone),
  });
});


// ------------------------------------------------------------------
// The contact form is public. The owner can disable the form. The
// server checks the fields, a honeypot field, the link count, and
// the time. The server limits attempts by the hashed IP address in
// D1. Cloudflare Turnstile checks the token if the owner set the
// keys. The system puts messages in the dashboard inbox. The system
// does not send email.
// ------------------------------------------------------------------

app.post('/contact', async (c) => {
  const settings = await getSettings(c.env.DB);
  if (!settings.contact_form_enabled) {
    return fail(
      c,
      403,
      'contact_disabled',
      'The contact form is inactive. Use a social link or the email address on the contact page.',
    );
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const ip = clientIp(c);
  const ipHash = await sha256Hex(ip || 'unknown');
  const emailForLimit =
    typeof body?.email === 'string' ? normaliseEmail(body.email) : '';

  const limit = await checkContactRateLimit(c.env.DB, ipHash);
  if (limit.locked) {
    c.header('retry-after', String(limit.retryAfterSeconds));
    return fail(
      c,
      429,
      'rate_limited',
      'You sent too many messages from this connection. Wait, then try again.',
    );
  }

  const result = validateContact(body);
  if (!result.ok) {
    return fail(c, 400, 'validation', 'Correct the fields with errors.', result.errors);
  }
  const { name, email, subject, message } = result.data;

  // Each spam test gives the same error message. A bot cannot learn
  // the test that rejected the message. Each rejected attempt counts
  // for the rate limit.
  const honeypot = typeof body?.website === 'string' ? body.website.trim() : '';
  const startedAt =
    typeof body?.form_started_at === 'number' ? body.form_started_at : null;
  const elapsedMs = startedAt === null ? null : Date.now() - startedAt;
  const spammy =
    honeypot.length > 0 ||
    countLinks(`${subject} ${message}`) > CONTACT_MAX_LINKS ||
    (elapsedMs !== null && (elapsedMs < 2000 || elapsedMs > 2 * 60 * 60 * 1000));
  if (spammy) {
    await recordContactAttempt(c.env.DB, ipHash, emailForLimit, false);
    return fail(
      c,
      400,
      'spam_check',
      'The system cannot send the message. Check the message, then try again.',
    );
  }

  const captcha = await verifyTurnstile(c.env, body?.turnstile_token, ip);
  if (!captcha.ok) {
    await recordContactAttempt(c.env.DB, ipHash, emailForLimit, false);
    if (captcha.reason === 'incomplete') {
      return fail(
        c,
        503,
        'captcha_misconfigured',
        'The spam test configuration is incomplete. The form is inactive. Use a social link or the email address.',
      );
    }
    return fail(
      c,
      403,
      'captcha_failed',
      'The spam test failed. Complete the spam test, then try again.',
    );
  }

  const id = newId();
  const now = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO contact_messages
       (id, name, email, subject, message, status, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'unread', 0, ?, ?)`,
  )
    .bind(id, name, email, subject, message, now, now)
    .run();
  await recordContactAttempt(c.env.DB, ipHash, email, true);
  return c.json(
    {
      ok: true,
      message: 'The system sent the message to the inbox. Thank you for the message.',
    },
    201,
  );
});

// ------------------------------------------------------------------
// Auth
// ------------------------------------------------------------------

async function startSession(c: ApiContext, adminId: string): Promise<void> {
  const { token } = await createSession(c.env.DB, adminId, {
    userAgent: c.req.header('user-agent'),
    ip: clientIp(c),
  });
  setCookie(c, SESSION_COOKIE, token, sessionCookieOptions(c.req.url));
}

app.get('/auth/status', async (c) => {
  const admin = await getAdmin(c.env.DB);
  const session = await getSession(c.env.DB, getCookie(c, SESSION_COOKIE));
  const pending = session
    ? null
    : await getPendingLogin(c.env.DB, getCookie(c, PENDING_LOGIN_COOKIE));
  return c.json({
    setup_required: admin === null,
    authenticated: session !== null,
    admin: session ? { email: session.admin.email } : null,
    // The password is correct. The user must enter a TOTP code. This state is not a session.
    totp_pending: pending !== null,
  });
});

app.post('/auth/setup', async (c) => {
  const existing = await getAdmin(c.env.DB);
  if (existing) {
    return fail(c, 409, 'already_setup', 'The setup is complete. Log in.');
  }
  if (!c.env.SETUP_TOKEN) {
    return fail(
      c,
      503,
      'setup_token_missing',
      'SETUP_TOKEN does not exist on the Worker. Set SETUP_TOKEN as a secret. Then run the setup again.',
    );
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const setupToken = typeof body?.setupToken === 'string' ? body.setupToken : '';
  const email = body?.email;
  const password = body?.password;
  if (!timingSafeEqual(setupToken, c.env.SETUP_TOKEN)) {
    return fail(c, 403, 'bad_setup_token', 'The setup token is incorrect. Enter the correct setup token.');
  }
  if (!isValidEmail(email)) {
    return fail(c, 400, 'bad_email', 'Enter a correct email address.');
  }
  const problem = passwordProblem(password);
  if (problem) return fail(c, 400, 'bad_password', problem);

  const admin = await createAdmin(c.env.DB, email, password as string);
  const seed = await seedDemo(c.env.DB, c.env.MEDIA, { settings: true });
  await startSession(c, admin.id);
  return c.json(
    {
      ok: true,
      admin: { email: admin.email },
      seeded_demo: seed.seeded,
      demo_counts: seed.counts,
      next_steps: [
        'Replace the sample name, tagline, and bio in Settings.',
        'Edit the sample life list items, books, drawings, and milestones. Delete a sample entry if you do not need the entry.',
        'Use the Remove all demo data button in the dashboard after you add your content.',
        'Enable two-factor authentication on the Security page in the dashboard.',
        'Delete the SETUP_TOKEN secret from the Worker.'
      ],
    },
    201,
  );
});

app.post('/auth/login', async (c) => {
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const email = typeof body?.email === 'string' ? normaliseEmail(body.email) : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const ip = clientIp(c);

  const limit = await checkLoginRateLimit(c.env.DB, email, ip);
  if (limit.locked) {
    c.header('retry-after', String(limit.retryAfterSeconds));
    return fail(
      c,
      429,
      'rate_limited',
      'You made too many failed login attempts. Try again later.',
    );
  }

  // The server checks Turnstile before the password if the owner set
  // the keys. A failed spam test does not count as a failed login.
  // A bot cannot block the owner with failed spam tests.
  const captcha = await verifyTurnstile(c.env, body?.turnstile_token, ip);
  if (!captcha.ok) {
    if (captcha.reason === 'incomplete') {
      return fail(
        c,
        503,
        'captcha_misconfigured',
        'The spam test configuration is incomplete. The login is inactive. Correct the Turnstile keys on the Worker.',
      );
    }
    return fail(
      c,
      403,
      'captcha_failed',
      'The spam test failed. Complete the spam test, then try again.',
    );
  }

  const admin = email ? await getAdminByEmail(c.env.DB, email) : null;
  const ok = admin !== null && (await checkAdminPassword(admin, password));
  if (!ok || !admin) {
    await recordLoginAttempt(c.env.DB, email, ip, false);
    return fail(c, 401, 'bad_credentials', 'The email address or the password is incorrect.');
  }
  if (totpEnabled(admin)) {
    // The password alone does not complete the login. The system
    // creates a short pending login. The system gives no session
    // cookie before the user enters a correct code.
    const pending = await createPendingLogin(c.env.DB, admin.id, {
      userAgent: c.req.header('user-agent'),
      ip,
    });
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    setCookie(
      c,
      PENDING_LOGIN_COOKIE,
      pending.token,
      pendingLoginCookieOptions(c.req.url),
    );
    return c.json({ ok: true, totp_required: true });
  }
  await recordLoginAttempt(c.env.DB, email, ip, true);
  await startSession(c, admin.id);
  return c.json({ ok: true, totp_required: false, admin: { email: admin.email } });
});

/**
 * The function checks a code with the TOTP secret of the admin.
 * The function rejects a code with an old counter. The function
 * then checks the recovery codes. The function returns the match type.
 */
async function checkSecondFactor(
  c: ApiContext,
  admin: AdminUser,
  code: string,
): Promise<'totp' | 'recovery' | null> {
  if (admin.totp_secret) {
    try {
      const secret = await unprotectSecret(admin.totp_secret, c.env.TOTP_SECRET_KEY);
      const counter = await verifyTotp(secret, code);
      if (counter !== null) {
        if (admin.totp_last_counter !== null && counter <= admin.totp_last_counter) {
          return null; // The user entered a code with an old counter.
        }
        await c.env.DB.prepare(
          `UPDATE admin_users SET totp_last_counter = ?, updated_at = ? WHERE id = ?`,
        )
          .bind(counter, nowIso(), admin.id)
          .run();
        return 'totp';
      }
    } catch {
      // The key is missing or incorrect. The function then checks the
      // recovery codes. The owner can still log in with a recovery code.
      console.error('[auth] The system cannot read the stored TOTP secret.');
    }
  }
  if (looksLikeRecoveryCode(code)) {
    const consumed = await consumeRecoveryCode(c.env.DB, admin.id, code);
    if (consumed) return 'recovery';
  }
  return null;
}

app.post('/auth/login/totp', async (c) => {
  const token = getCookie(c, PENDING_LOGIN_COOKIE);
  const pending = await getPendingLogin(c.env.DB, token);
  if (!pending || !token) {
    deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
    return fail(
      c,
      401,
      'no_pending_login',
      'This login step expired. Enter the password again.',
    );
  }
  const admin = await getAdmin(c.env.DB);
  if (!admin || admin.id !== pending.admin_id || !totpEnabled(admin)) {
    await destroyPendingLogin(c.env.DB, token);
    deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
    return fail(c, 401, 'no_pending_login', 'Enter the password again.');
  }
  const ip = clientIp(c);
  const limit = await checkLoginRateLimit(c.env.DB, admin.email, ip);
  if (limit.locked) {
    c.header('retry-after', String(limit.retryAfterSeconds));
    return fail(c, 429, 'rate_limited', 'You made too many failed attempts. Try again later.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const code = typeof body?.code === 'string' ? body.code : '';
  const matched = code ? await checkSecondFactor(c, admin, code) : null;
  if (!matched) {
    const attempts = await recordPendingLoginFailure(c.env.DB, pending.id);
    await recordLoginAttempt(c.env.DB, admin.email, ip, false);
    if (attempts >= PENDING_LOGIN_MAX_ATTEMPTS) {
      await destroyPendingLogin(c.env.DB, token);
      deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
      return fail(
        c,
        429,
        'rate_limited',
        'You entered too many incorrect codes. Enter the password again.',
      );
    }
    return fail(c, 401, 'bad_code', 'The code is incorrect. Enter the next code.');
  }
  await destroyPendingLogin(c.env.DB, token);
  deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
  await recordLoginAttempt(c.env.DB, admin.email, ip, true);
  await startSession(c, admin.id);
  return c.json({
    ok: true,
    admin: { email: admin.email },
    recovery_code_used: matched === 'recovery',
    recovery_codes_remaining: await recoveryCodesRemaining(c.env.DB, admin.id),
  });
});

app.post('/auth/login/cancel', async (c) => {
  const token = getCookie(c, PENDING_LOGIN_COOKIE);
  if (token) await destroyPendingLogin(c.env.DB, token);
  deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

app.post('/auth/logout', async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) await destroySession(c.env.DB, token);
  const pendingToken = getCookie(c, PENDING_LOGIN_COOKIE);
  if (pendingToken) await destroyPendingLogin(c.env.DB, pendingToken);
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  deleteCookie(c, PENDING_LOGIN_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

app.get('/auth/me', async (c) => {
  const session = await getSession(c.env.DB, getCookie(c, SESSION_COOKIE));
  if (!session) return fail(c, 401, 'unauthenticated', 'Log in to use this endpoint.');
  return c.json({ admin: { email: session.admin.email }, expires_at: session.expires_at });
});

// ------------------------------------------------------------------
// Admin endpoints. The user must log in first.
// ------------------------------------------------------------------

app.use('/admin/*', async (c, next) => {
  const session = await getSession(c.env.DB, getCookie(c, SESSION_COOKIE));
  if (!session) return fail(c, 401, 'unauthenticated', 'Log in to use this endpoint.');
  c.set('session', session);
  await next();
});

app.post('/admin/change-password', async (c) => {
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const current = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
  const next = body?.newPassword;
  const problem = passwordProblem(next);
  if (problem) return fail(c, 400, 'bad_password', problem);
  const admin = await getAdmin(c.env.DB);
  if (!admin || !(await checkAdminPassword(admin, current))) {
    return fail(c, 401, 'bad_credentials', 'The current password is incorrect.');
  }
  await setAdminPassword(c.env.DB, admin.id, next as string);
  await destroyAllSessions(c.env.DB, admin.id);
  await startSession(c, admin.id);
  return c.json({ ok: true });
});

// ------------------------------------------------------------------
// Security endpoints control TOTP, recovery codes, and the disable
// action. The site does not send recovery email. A recovery code
// helps after a phone loss. The README gives the manual D1 reset steps.
// ------------------------------------------------------------------

async function securityState(c: ApiContext, admin: AdminUser) {
  return {
    totp_enabled: totpEnabled(admin),
    totp_pending: Boolean(admin.totp_pending_secret),
    totp_enabled_at: admin.totp_enabled_at,
    recovery_codes_remaining: await recoveryCodesRemaining(c.env.DB, admin.id),
    secret_encrypted: Boolean(admin.totp_secret?.startsWith('enc:v1:')),
  };
}

app.get('/admin/security', async (c) => {
  const admin = await getAdmin(c.env.DB);
  if (!admin) return fail(c, 404, 'not_found', 'The admin account does not exist.');
  return c.json({ security: await securityState(c, admin) });
});

app.post('/admin/totp/enrol', async (c) => {
  const admin = await getAdmin(c.env.DB);
  if (!admin) return fail(c, 404, 'not_found', 'The admin account does not exist.');
  if (totpEnabled(admin)) {
    return fail(c, 409, 'totp_already_enabled', 'Two-factor authentication is active.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!(await checkAdminPassword(admin, password))) {
    return fail(c, 401, 'bad_credentials', 'The current password is incorrect.');
  }
  const secret = generateTotpSecret();
  await c.env.DB.prepare(
    `UPDATE admin_users SET totp_pending_secret = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(await protectSecret(secret, c.env.TOTP_SECRET_KEY), nowIso(), admin.id)
    .run();
  const settings = await getSettings(c.env.DB);
  const issuer = settings.display_name || 'The site';
  return c.json({
    secret,
    secret_formatted: formatSecret(secret),
    otpauth_url: otpauthUrl({ issuer, account: admin.email, secret }),
    issuer,
    account: admin.email,
  });
});

app.post('/admin/totp/confirm', async (c) => {
  const admin = await getAdmin(c.env.DB);
  if (!admin) return fail(c, 404, 'not_found', 'The admin account does not exist.');
  if (totpEnabled(admin)) {
    return fail(c, 409, 'totp_already_enabled', 'Two-factor authentication is active.');
  }
  if (!admin.totp_pending_secret) {
    return fail(c, 400, 'no_pending_enrolment', 'Start the TOTP configuration first.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const code = typeof body?.code === 'string' ? body.code : '';
  let secret: string;
  try {
    secret = await unprotectSecret(admin.totp_pending_secret, c.env.TOTP_SECRET_KEY);
  } catch {
    return fail(
      c,
      500,
      'totp_secret_unreadable',
      'The system cannot read the pending secret. Check TOTP_SECRET_KEY. Then configure TOTP again.',
    );
  }
  const counter = await verifyTotp(secret, code);
  if (counter === null) {
    return fail(c, 401, 'bad_code', 'The code is incorrect. Enter the next code.');
  }
  await c.env.DB.prepare(
    `UPDATE admin_users
     SET totp_secret = totp_pending_secret, totp_pending_secret = NULL,
         totp_enabled = 1, totp_enabled_at = ?, totp_last_counter = ?,
         updated_at = ?
     WHERE id = ?`,
  )
    .bind(nowIso(), counter, nowIso(), admin.id)
    .run();
  const recoveryCodes = await replaceRecoveryCodes(c.env.DB, admin.id);
  const fresh = await getAdmin(c.env.DB);
  return c.json({
    ok: true,
    // The system shows the codes 1 time. The system stores only hashes.
    recovery_codes: recoveryCodes,
    security: fresh ? await securityState(c, fresh) : null,
  });
});

app.post('/admin/totp/recovery-codes', async (c) => {
  const admin = await getAdmin(c.env.DB);
  if (!admin || !totpEnabled(admin)) {
    return fail(c, 400, 'totp_not_enabled', 'Two-factor authentication is inactive.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const password = typeof body?.password === 'string' ? body.password : '';
  const code = typeof body?.code === 'string' ? body.code : '';
  if (!(await checkAdminPassword(admin, password))) {
    return fail(c, 401, 'bad_credentials', 'The current password is incorrect.');
  }
  const matched = await checkSecondFactor(c, admin, code);
  if (!matched) {
    return fail(c, 401, 'bad_code', 'The code is incorrect. Enter the next code.');
  }
  const recoveryCodes = await replaceRecoveryCodes(c.env.DB, admin.id);
  const fresh = await getAdmin(c.env.DB);
  return c.json({
    ok: true,
    recovery_codes: recoveryCodes,
    security: fresh ? await securityState(c, fresh) : null,
  });
});

app.post('/admin/totp/disable', async (c) => {
  const admin = await getAdmin(c.env.DB);
  if (!admin || !totpEnabled(admin)) {
    return fail(c, 400, 'totp_not_enabled', 'Two-factor authentication is inactive.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const password = typeof body?.password === 'string' ? body.password : '';
  const code = typeof body?.code === 'string' ? body.code : '';
  if (!(await checkAdminPassword(admin, password))) {
    return fail(c, 401, 'bad_credentials', 'The current password is incorrect.');
  }
  const matched = await checkSecondFactor(c, admin, code);
  if (!matched) {
    return fail(
      c,
      401,
      'bad_code',
      'Enter a current authenticator code or a recovery code to disable two-factor authentication.',
    );
  }
  await c.env.DB.prepare(
    `UPDATE admin_users
     SET totp_secret = NULL, totp_pending_secret = NULL, totp_enabled = 0,
         totp_enabled_at = NULL, totp_last_counter = NULL, updated_at = ?
     WHERE id = ?`,
  )
    .bind(nowIso(), admin.id)
    .run();
  await deleteRecoveryCodes(c.env.DB, admin.id);
  // The system ends the other sessions. The system creates a new session for this user.
  await destroyAllSessions(c.env.DB, admin.id);
  await startSession(c, admin.id);
  const fresh = await getAdmin(c.env.DB);
  return c.json({
    ok: true,
    security: fresh ? await securityState(c, fresh) : null,
  });
});

app.get('/admin/overview', async (c) => {
  const [settings, stats, demo, admin, inbox] = await Promise.all([
    getSettings(c.env.DB),
    computeStats(c),
    demoCounts(c.env.DB),
    getAdmin(c.env.DB),
    inboxCounts(c.env.DB),
  ]);
  return c.json({
    admin: { email: c.get('session').admin.email },
    settings,
    stats,
    demo,
    inbox,
    turnstile: turnstileStatus(c.env),
    security: admin ? await securityState(c, admin) : null,
  });
});

// ------------------------------------------------------------------
// The inbox has contact form messages. The /admin/* middleware
// requires a login. The dashboard reply button uses a mailto link.
// The Worker does not send email.
// ------------------------------------------------------------------

app.get('/admin/inbox', async (c) => {
  const status = c.req.query('status');
  const where =
    status === 'unread' || status === 'read' || status === 'archived'
      ? 'WHERE status = ?'
      : status === 'all'
        ? ''
        : "WHERE status != 'archived'";
  const binds =
    status === 'unread' || status === 'read' || status === 'archived'
      ? [status]
      : [];
  const rows = await listRows(
    c,
    `SELECT * FROM contact_messages ${where}
     ORDER BY created_at DESC LIMIT 200`,
    binds,
  );
  return c.json({
    items: rows.map(mapContactMessage),
    counts: await inboxCounts(c.env.DB),
  });
});

app.get('/admin/inbox/:id', async (c) => {
  const row = await getRow(c, 'contact_messages', c.req.param('id'));
  if (!row) return fail(c, 404, 'not_found', 'The message does not exist.');
  return c.json({ item: mapContactMessage(row) });
});

app.patch('/admin/inbox/:id', async (c) => {
  const id = c.req.param('id');
  const existing = await getRow(c, 'contact_messages', id);
  if (!existing) return fail(c, 404, 'not_found', 'The message does not exist.');
  const result = validateContactStatus(await readJson(c));
  if (!result.ok) {
    return fail(c, 400, 'validation', 'Correct the fields with errors.', result.errors);
  }
  await c.env.DB.prepare(
    `UPDATE contact_messages SET status = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(result.data.status, nowIso(), id)
    .run();
  const row = await getRow(c, 'contact_messages', id);
  return c.json({
    item: mapContactMessage(row!),
    counts: await inboxCounts(c.env.DB),
  });
});

app.delete('/admin/inbox/:id', async (c) => {
  const id = c.req.param('id');
  const existing = await getRow(c, 'contact_messages', id);
  if (!existing) return fail(c, 404, 'not_found', 'The message does not exist.');
  await c.env.DB.prepare(`DELETE FROM contact_messages WHERE id = ?`)
    .bind(id)
    .run();
  return c.json({ ok: true, counts: await inboxCounts(c.env.DB) });
});

app.put('/admin/settings', async (c) => {
  const result = validateSettings(await readJson(c));
  if (!result.ok) {
    return fail(c, 400, 'validation', 'Correct the settings with errors.', result.errors);
  }
  const settings = await updateSettings(c.env.DB, result.data);
  return c.json({ settings });
});

// The generic CRUD code controls the 4 content tables.
interface CrudConfig<TInput extends object, TOut> {
  table: string;
  validate: (input: unknown, partial: boolean) => Validation<TInput>;
  map: (row: Row) => TOut;
  /** The function changes correct input data to column values. */
  columns: (data: TInput) => Record<string, unknown>;
}

function registerCrud<TInput extends object, TOut>(
  path: string,
  config: CrudConfig<TInput, TOut>,
) {
  app.post(`/admin/${path}`, async (c) => {
    const result = config.validate(await readJson(c), false);
    if (!result.ok) {
      return fail(c, 400, 'validation', 'Correct the fields with errors.', result.errors);
    }
    const columns = config.columns(result.data);
    const id = newId();
    const now = nowIso();
    const names = Object.keys(columns);
    await c.env.DB.prepare(
      `INSERT INTO ${config.table} (id, ${names.join(', ')}, is_demo, created_at, updated_at)
       VALUES (?, ${names.map(() => '?').join(', ')}, 0, ?, ?)`,
    )
      .bind(id, ...names.map((name) => columns[name]), now, now)
      .run();
    const row = await getRow(c, config.table, id);
    return c.json({ item: config.map(row!) }, 201);
  });

  const update = (partial: boolean) => async (c: ApiContext) => {
    const id = c.req.param('id')!;
    const existing = await getRow(c, config.table, id);
    if (!existing) return fail(c, 404, 'not_found', 'The item does not exist.');
    const result = config.validate(await readJson(c), partial);
    if (!result.ok) {
      return fail(c, 400, 'validation', 'Correct the fields with errors.', result.errors);
    }
    const columns = config.columns(result.data);
    const names = Object.keys(columns);
    if (names.length === 0) {
      return fail(c, 400, 'validation', 'Send 1 field or more to update.');
    }
    // An edit changes a demo row to a user row. The demo removal keeps the row.
    await c.env.DB.prepare(
      `UPDATE ${config.table}
       SET ${names.map((name) => `${name} = ?`).join(', ')}, is_demo = 0, updated_at = ?
       WHERE id = ?`,
    )
      .bind(...names.map((name) => columns[name]), nowIso(), id)
      .run();
    const row = await getRow(c, config.table, id);
    return c.json({ item: config.map(row!) });
  };

  app.put(`/admin/${path}/:id`, update(false));
  app.patch(`/admin/${path}/:id`, update(true));

  app.delete(`/admin/${path}/:id`, async (c) => {
    const id = c.req.param('id');
    const existing = await getRow(c, config.table, id);
    if (!existing) return fail(c, 404, 'not_found', 'The item does not exist.');
    await c.env.DB.prepare(`DELETE FROM ${config.table} WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  });
}

registerCrud('life-items', {
  table: 'life_items',
  validate: validateLifeItem,
  map: mapLifeItem,
  columns: (data) => {
    const out: Record<string, unknown> = { ...data };
    if (data.ladder !== undefined) out.ladder = JSON.stringify(data.ladder);
    return out;
  },
});

registerCrud('books', {
  table: 'books',
  validate: validateBook,
  map: mapBook,
  columns: (data) => ({
    ...data,
    ...(data.favourite !== undefined ? { favourite: data.favourite ? 1 : 0 } : {}),
  }),
});

registerCrud('drawings', {
  table: 'drawings',
  validate: validateDrawing,
  map: mapDrawing,
  columns: (data) => ({ ...data }),
});

registerCrud('milestones', {
  table: 'milestones',
  validate: validateMilestone,
  map: mapMilestone,
  columns: (data) => ({ ...data }),
});

// ------------------------------------------------------------------
// Uploads and demo controls
// ------------------------------------------------------------------

app.post('/admin/upload', async (c) => {
  if (!c.env.MEDIA) {
    return fail(c, 503, 'media_missing', 'Configure the R2 binding MEDIA.');
  }
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return fail(c, 400, 'bad_upload', 'Send multipart form data with a file field.');
  }
  const file = form.get('file');
  if (!(file instanceof File)) {
    return fail(c, 400, 'bad_upload', 'Put the image in the "file" field.');
  }
  const folderValue = form.get('folder');
  const folder: UploadFolder = (UPLOAD_FOLDERS as readonly string[]).includes(
    String(folderValue),
  )
    ? (folderValue as UploadFolder)
    : 'misc';

  if (!isSupportedImageType(file.type)) {
    return fail(
      c,
      415,
      'bad_image_type',
      'Use only a JPEG, PNG, WebP, GIF, AVIF, or SVG image.',
    );
  }
  if (file.size === 0) return fail(c, 400, 'bad_upload', 'The file has no data. Select a different file.');
  if (file.size > MAX_UPLOAD_BYTES) {
    return fail(c, 413, 'too_large', 'Use an image with a size of 10 MB or less.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = sniffImageProblem(bytes, file.type);
  if (problem) return fail(c, 415, 'bad_image_type', problem);

  const key = makeImageKey(folder, file.type);
  await c.env.MEDIA.put(key, bytes, {
    httpMetadata: { contentType: file.type },
  });
  return c.json(
    { key, url: mediaUrl(key), content_type: file.type, size: file.size },
    201,
  );
});

app.post('/admin/media/delete', async (c) => {
  if (!c.env.MEDIA) {
    return fail(c, 503, 'media_missing', 'Configure the R2 binding MEDIA.');
  }
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const key = typeof body?.key === 'string' ? body.key : '';
  if (!key || key.includes('..') || key.startsWith('/')) {
    return fail(c, 400, 'bad_key', 'Send the image key for deletion.');
  }
  await c.env.MEDIA.delete(key);
  return c.json({ ok: true });
});

app.get('/admin/demo', async (c) => c.json({ demo: await demoCounts(c.env.DB) }));

app.post('/admin/demo/clear', async (c) => {
  const body = (await readJson(c)) as Record<string, unknown> | null;
  if (body?.confirm !== 'CLEAR DEMO') {
    return fail(
      c,
      400,
      'confirm_required',
      'Send {"confirm": "CLEAR DEMO"} to remove the demo content. The system keeps your entries.',
    );
  }
  const counts = await clearDemo(c.env.DB, c.env.MEDIA);
  return c.json({
    ok: true,
    demo: counts,
    settings: await getSettings(c.env.DB),
    stats: await computeStats(c),
  });
});

app.post('/admin/demo/reseed', async (c) => {
  const body = (await readJson(c)) as Record<string, unknown> | null;
  const settings = await getSettings(c.env.DB);
  // The system restores demo settings only after a request or in
  // demo mode. The action keeps the text of the owner.
  const withSettings = body?.settings === true || settings.demo_mode;
  const result = await seedDemo(c.env.DB, c.env.MEDIA, { settings: withSettings });
  return c.json({
    ok: true,
    seeded: result.seeded,
    demo: result.counts,
    settings: await getSettings(c.env.DB),
  });
});
