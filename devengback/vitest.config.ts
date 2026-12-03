import { defineConfig } from 'vitest/config';

/**
 * Vitest configuration for the Castiro backend.
 *
 * Tests are co-located in the ./tests directory and run fully offline —
 * external services (SMTP, Stripe, OpenAI, Postgres) are mocked at the test
 * level so the suite is hermetic and demo-safe.
 */
export default defineConfig({
  test: {
    root: __dirname,
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 10000,
  },
});
