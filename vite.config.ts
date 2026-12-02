import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [svelte()],
  build: {
    minify: true,
    sourcemap: true
  },
  base: command === 'build' ? '/StarsectorHTML/' : '/',
}));
