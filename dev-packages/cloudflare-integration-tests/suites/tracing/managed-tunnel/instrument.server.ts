import { defineCloudflareOptions, serveTunnelIntegration } from '@mytracelight/cloudflare';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1,
  integrations: [serveTunnelIntegration()],
}));
