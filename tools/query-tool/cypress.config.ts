import { defineConfig } from 'cypress';
import fs from 'fs';
import path from 'path';
import { globSync } from 'glob';

export default defineConfig({
  viewportWidth: 1200,
  viewportHeight: 720,
  e2e: {
    specPattern: 'cypress/e2e/*',
    experimentalStudio: true,
    baseUrl: 'http://localhost:5173',
    setupNodeEvents(on) {
      on('task', {
        async getLatestFile({ pattern, startedAt }) {
          // The HTTP response can arrive before Chrome finishes writing the TSV.
          const deadline = Date.now() + 5000;
          do {
            const latest = globSync(pattern)
              .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
              .filter(({ mtime }) => mtime >= startedAt)
              .sort((a, b) => b.mtime - a.mtime)[0];

            if (latest) return path.resolve(latest.file);
            await new Promise((resolve) => setTimeout(resolve, 100));
          } while (Date.now() < deadline);
          return null;
        },
      });
    },
  },

  component: {
    specPattern: ['cypress/component/*', 'cypress/unit/*'],
    devServer: {
      framework: 'react',
      bundler: 'vite',
    },
  },
});
