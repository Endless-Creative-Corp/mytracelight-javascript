import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: `pnpm start`,
  eventProxyPort: 3032,
});

export default config;
