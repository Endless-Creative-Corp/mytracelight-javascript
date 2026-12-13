import { defineCloudflareOptions } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string; TRACES_SAMPLE_RATE: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: env.TRACES_SAMPLE_RATE ? Number(env.TRACES_SAMPLE_RATE) : undefined,
}));
