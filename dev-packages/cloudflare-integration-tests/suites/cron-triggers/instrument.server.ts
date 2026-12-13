import { cronTriggersIntegration, defineCloudflareOptions } from '@mytracelight/cloudflare';
import { monitorSlugs } from './monitorSlugs';

export default defineCloudflareOptions((env: { MYTRACELIGHT_DSN: string; CACHE_CLIENT?: string }) => ({
  dsn: env.MYTRACELIGHT_DSN,
  cacheClient: env.CACHE_CLIENT !== 'false',
  integrations: [cronTriggersIntegration({ monitorSlug: cron => monitorSlugs[cron] })],
}));
