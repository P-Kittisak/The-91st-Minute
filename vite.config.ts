import { defineConfig } from 'vite';

// Relative base so the build also works from a GitHub Pages sub-folder.
export default defineConfig({ base: './', build: { target: 'es2022' } });
