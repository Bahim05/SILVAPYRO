import { defineConfig } from 'vite';

// Static app, no backend. data/ lives at the project root and is imported
// directly as JSON from src/, so the dev server must be allowed to read it.
export default defineConfig({
  // Relative asset paths so the build works from any GitHub Pages subpath (user.github.io/repo/).
  base: './',
  server: { port: 5173, fs: { allow: ['.'] } },
  // One local bundle (Three.js plus the exported forest) opened offline: size is expected.
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    passWithNoTests: true,
  },
});
