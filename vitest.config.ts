import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const shared = {
  // Mirrors the "source" condition of package.json "imports".
  resolve: {
    alias: [
      { find: /^#(.*)\.js$/, replacement: fileURLToPath(new URL('src/$1.ts', import.meta.url)) },
    ],
  },
};

const setupFiles = ['tests/support/isolate-process.ts'];

export default defineConfig({
  test: {
    projects: [
      { ...shared, test: { name: 'unit', include: ['src/**/*.test.ts'], setupFiles } },
      {
        ...shared,
        test: {
          name: 'integration',
          include: ['tests/{integration,e2e}/**/*.test.ts'],
          setupFiles,
          testTimeout: 30_000,
        },
      },
    ],
  },
});
