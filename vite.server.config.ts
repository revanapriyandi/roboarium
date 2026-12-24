import { join } from 'node:path';

import { defineConfig } from 'vite';

// Node does not run TypeScript inside node_modules, so the published package holds plain JavaScript.
export default defineConfig({
  build: {
    ssr: join(import.meta.dirname, 'src/server/main.ts'),
    outDir: join(import.meta.dirname, 'dist/server'),
    emptyOutDir: true,
    target: 'node22',
    rolldownOptions: { output: { entryFileNames: 'main.js' } },
  },
});
