import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: `pnpm preview --port 3030`,
  port: 3030,
});

export default {
  ...config,
  workers: process.env.CI ? 4 : config.workers,
};
