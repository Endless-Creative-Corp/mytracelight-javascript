import type { Config } from '@react-router/dev/config';
import { mytracelightOnBuildEnd } from '@mytracelight/react-router/vite';

export default {
  ssr: true,
  subResourceIntegrity: true,
  buildEnd: async ({ viteConfig, reactRouterConfig, buildManifest }) => {
    await mytracelightOnBuildEnd({ viteConfig, reactRouterConfig, buildManifest });
  },
} satisfies Config;
