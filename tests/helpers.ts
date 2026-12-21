/**
 * In-memory fakes for D1 (backed by node:sqlite) and R2, so the API
 * can be integration tested without Cloudflare.
 */
import { DatabaseSync } from 'node:sqlite';
import type { AppEnv } from '../src/lib/types';

type Value = string | number | null;

class FakeStatement {
  private binds: Value[] = [];
  constructor(
    private db: InstanceType<typeof DatabaseSync>,
    private sql: string,
  ) {}
  bind(...values: Value[]) {
    this.binds = values;
    return this;
  }
  async first<T>(): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.binds);
    return (row as T) ?? null;
  }
  async all<T>(): Promise<{ results: T[]; success: true; meta: object }> {
    const results = this.db.prepare(this.sql).all(...this.binds) as T[];
    return { results, success: true, meta: {} };
  }
  async run(): Promise<{ success: true; meta: { changes: number } }> {
    const info = this.db.prepare(this.sql).run(...this.binds);
    return { success: true, meta: { changes: Number(info.changes) } };
  }
}

export function fakeD1(): D1Database {
  const db = new DatabaseSync(':memory:');
  const fake = {
    prepare: (sql: string) => new FakeStatement(db, sql),
    batch: async (statements: FakeStatement[]) => {
      const out = [];
      for (const statement of statements) out.push(await statement.run());
      return out;
    },
    exec: async (sql: string) => {
      db.exec(sql);
      return { count: 0, duration: 0 };
    },
  };
  return fake as unknown as D1Database;
}

interface StoredObject {
  bytes: Uint8Array;
  contentType: string;
  uploaded: Date;
}

export function fakeR2(): R2Bucket & { store: Map<string, StoredObject> } {
  const store = new Map<string, StoredObject>();
  const fake = {
    store,
    async put(
      key: string,
      value: Uint8Array | string | ArrayBuffer,
      options?: { httpMetadata?: { contentType?: string } },
    ) {
      const bytes =
        typeof value === 'string'
          ? new TextEncoder().encode(value)
          : value instanceof ArrayBuffer
            ? new Uint8Array(value)
            : value;
      store.set(key, {
        bytes,
        contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream',
        uploaded: new Date(),
      });
      return { key };
    },
    async get(key: string) {
      const object = store.get(key);
      if (!object) return null;
      return {
        body: object.bytes,
        httpEtag: `"${key}-${object.bytes.length}"`,
        writeHttpMetadata(headers: Headers) {
          headers.set('content-type', object.contentType);
        },
      };
    },
    async delete(key: string | string[]) {
      for (const one of Array.isArray(key) ? key : [key]) store.delete(one);
    },
    async list(options: { cursor?: string; limit?: number } = {}) {
      const keys = [...store.keys()].sort();
      const start = options.cursor ? Number(options.cursor) : 0;
      const limit = options.limit ?? 1000;
      const slice = keys.slice(start, start + limit);
      const end = start + slice.length;
      return {
        objects: slice.map((key) => ({
          key,
          size: store.get(key)!.bytes.length,
          uploaded: store.get(key)!.uploaded,
        })),
        truncated: end < keys.length,
        cursor: end < keys.length ? String(end) : undefined,
        delimitedPrefixes: [],
      };
    },
    async head(key: string) {
      return store.has(key) ? { key } : null;
    },
  };
  return fake as unknown as R2Bucket & { store: Map<string, StoredObject> };
}

export function fakeEnv(overrides: Partial<AppEnv> = {}): AppEnv {
  return {
    DB: fakeD1(),
    MEDIA: fakeR2(),
    SETUP_TOKEN: 'test-setup-token-with-32-characters-or-more',
    TOTP_SECRET_KEY: 'test-totp-key-with-32-characters-or-more',
    IMAGE_TRANSFORMS: 'on',
    ...overrides,
  };
}
