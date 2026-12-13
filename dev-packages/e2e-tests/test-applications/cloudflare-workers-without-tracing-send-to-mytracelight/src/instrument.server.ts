import { defineCloudflareOptions } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: Env) => ({
  dsn: env.E2E_TEST_DSN,
}));
