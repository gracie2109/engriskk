import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['packages/*'],
    coverage: { provider: 'v8', include: ['packages/core/src/**'], exclude: ['**/*.test.ts', '**/index.ts', '**/types/**'] },
  },
});
