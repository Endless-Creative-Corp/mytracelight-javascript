import { mytracelightSolidStart } from '@mytracelight/solidstart/vite';
import { solidStart } from '@solidjs/start/config';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/app/',
  plugins: [solidStart(), mytracelightSolidStart(), nitro({ serverDir: './server' })],
});
