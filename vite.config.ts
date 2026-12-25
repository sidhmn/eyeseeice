import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Lets the page load only its own code, so injected scripts would not run. */
function contentSecurityPolicy(serverUrl = ''): Plugin {
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self' data:",
    `img-src 'self' blob: data: https://tile.openstreetmap.org ${serverUrl}`,
    `connect-src 'self' ${serverUrl}`,
    "base-uri 'none'",
    "form-action 'self'",
  ];
  return {
    name: 'content-security-policy',
    apply: 'build', // The dev server relies on inline scripts.
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: policy.map((rule) => rule.trim()).join('; '),
        },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the site from a folder named after the repository.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    contentSecurityPolicy(loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL),
  ],
  test: { include: ['src/**/*.test.ts', 'tests/{db,functions}/**/*.test.ts'] },
}));
