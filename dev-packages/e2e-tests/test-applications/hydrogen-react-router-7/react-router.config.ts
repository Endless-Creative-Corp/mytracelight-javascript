import type { Config } from '@react-router/dev/config';
import { mytracelightOnBuildEnd } from '@mytracelight/react-router/vite';

export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  ssr: true,
  buildEnd: async ({ viteConfig, reactRouterConfig, buildManifest }) => {
    // ...
    // Call this at the end of the hook
    await mytracelightOnBuildEnd({ viteConfig, reactRouterConfig, buildManifest });
  },
} satisfies Config;
