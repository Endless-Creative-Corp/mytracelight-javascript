import { defineCloudflareOptions } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
}));
