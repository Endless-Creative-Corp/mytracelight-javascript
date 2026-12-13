import { reactRouter } from '@react-router/dev/vite';
import { mytracelightReactRouter } from '@mytracelight/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(config => ({
  plugins: [reactRouter(), mytracelightReactRouter({ sourcemaps: { disable: true } }, config)],
}));
