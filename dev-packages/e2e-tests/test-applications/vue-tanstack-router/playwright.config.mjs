import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: 'pnpm preview --port 4173',
  port: 4173,
});

export default config;
