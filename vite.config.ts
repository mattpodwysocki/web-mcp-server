import { defineConfig } from 'vite';

// Vite is used for the demo only — the library is compiled with tsc directly.
export default defineConfig({
  root: 'demo',
  envDir: '../',
  build: { outDir: '../dist-demo' }
});
