import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: 'pnpm start',
});

export default config;
