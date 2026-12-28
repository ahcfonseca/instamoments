import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    env: { DATABASE_URL: 'postgresql://test@127.0.0.1:1/instamoments_test' },
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
