import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The login tests run the real PBKDF2 count, so a busy computer needs more than 5 seconds.
    testTimeout: 30_000,
  },
});
