import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: 'node src/app.ts',
});

export default config;
