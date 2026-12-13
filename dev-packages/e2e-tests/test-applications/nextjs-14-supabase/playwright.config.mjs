import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: `pnpm dev`,
  port: 3030,
});

export default config;
