import { reactRouter } from '@react-router/dev/vite';
import { mytracelightReactRouter } from '@mytracelight/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(async config => ({
  plugins: [
    reactRouter(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...((await mytracelightReactRouter({ sourcemaps: { disable: true } }, config)) as any[]),
  ],
}));
