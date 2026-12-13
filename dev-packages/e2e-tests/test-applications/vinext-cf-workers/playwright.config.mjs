import { getPlaywrightConfig } from '@mytracelight-internal/test-utils';

export default getPlaywrightConfig({
  startCommand: 'pnpm preview',
  port: 3030,
});
