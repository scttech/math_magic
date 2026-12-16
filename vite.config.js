import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = import.meta.dirname;

// Every page is its own build entry. A new .html file in pages/ is picked up automatically.
const pages = readdirSync(resolve(root, 'pages'))
  .filter((file) => file.endsWith('.html'))
  .map((file) => resolve(root, 'pages', file));

export default defineConfig({
  // Relative URLs, so the build works under /math_magic/ on GitHub Pages or anywhere else.
  base: './',
  server: { port: 8080 },
  preview: { port: 8080 },
  build: {
    rollupOptions: {
      input: [resolve(root, 'index.html'), ...pages],
    },
  },
});
