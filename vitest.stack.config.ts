import { defineConfig } from 'vitest/config';

// These tests need a running local Supabase, so they are not part of "npm test".
export default defineConfig({
  test: { include: ['tests/stack/**/*.test.ts'], testTimeout: 20_000, hookTimeout: 20_000 },
});
