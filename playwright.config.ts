import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  // Test production builds: one without a server configured, and one with.
  // --bypass-lock lets the two servers run side by side.
  webServer: [
    {
      command: 'npm run build && npm run preview -- --strictPort --bypass-lock',
      url,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
    },
    {
      command:
        'npx vite build --outDir dist-connected && npx vite preview --outDir dist-connected --port 4174 --strictPort --bypass-lock',
      url: 'http://localhost:4174',
      env: {
        VITE_SUPABASE_URL: 'http://supabase.test',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key',
      },
    },
  ],
});
