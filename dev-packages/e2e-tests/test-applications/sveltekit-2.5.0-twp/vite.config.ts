import { mytracelightSvelteKit } from '@mytracelight/sveltekit/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    mytracelightSvelteKit({
      autoUploadSourceMaps: false,
    }),
    sveltekit(),
  ],
});
