import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  isValidEmail,
  passwordProblem,
  randomToken,
  sha256Hex,
  timingSafeEqual,
  verifyPassword,
} from '../src/lib/crypto';

describe('password hashing', () => {
  it('hashes and verifies, storing salt and iterations', async () => {
    const record = await hashPassword('correct horse battery', 1000);
    expect(record.password_salt.length).toBeGreaterThan(10);
    expect(record.password_iterations).toBe(1000);
    expect(record.password_hash).not.toContain('correct');
    await expect(verifyPassword('correct horse battery', record)).resolves.toBe(true);
    await expect(verifyPassword('wrong password here', record)).resolves.toBe(false);
  });

  it('uses a fresh salt every time', async () => {
    const a = await hashPassword('same password twice', 1000);
    const b = await hashPassword('same password twice', 1000);
    expect(a.password_salt).not.toBe(b.password_salt);
    expect(a.password_hash).not.toBe(b.password_hash);
  });

  it('rejects tampered records instead of throwing', async () => {
    const record = await hashPassword('correct horse battery', 1000);
    await expect(
      verifyPassword('correct horse battery', { ...record, password_salt: '!!' }),
    ).resolves.toBe(false);
  });
});

describe('tokens and comparison', () => {
  it('makes unique url-safe tokens', () => {
    const tokens = new Set(Array.from({ length: 50 }, () => randomToken()));
    expect(tokens.size).toBe(50);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('hashes tokens deterministically', async () => {
    await expect(sha256Hex('abc')).resolves.toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('compares in constant time semantics', () => {
    expect(timingSafeEqual('secret', 'secret')).toBe(true);
    expect(timingSafeEqual('secret', 'secrex')).toBe(false);
    expect(timingSafeEqual('secret', 'secret-longer')).toBe(false);
  });
});

describe('password and email policy', () => {
  it('requires at least 10 characters', () => {
    expect(passwordProblem('short')).not.toBeNull();
    expect(passwordProblem('long-enough-password')).toBeNull();
    expect(passwordProblem(undefined)).not.toBeNull();
  });

  it('validates emails', () => {
    expect(isValidEmail('person@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
  });
});
