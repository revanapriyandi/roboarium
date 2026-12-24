import { join } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: join(import.meta.dirname, 'src/client'),
  plugins: [react()],
  build: {
    outDir: join(import.meta.dirname, 'dist/web'),
    emptyOutDir: true,
    // The licences of three.js, React, Motion and the font ask to be passed on.
    license: { fileName: 'licenses.md' },
    // three.js alone is larger than the default limit, and the page needs all of it at once.
    chunkSizeWarningLimit: 1200,
  },
});
