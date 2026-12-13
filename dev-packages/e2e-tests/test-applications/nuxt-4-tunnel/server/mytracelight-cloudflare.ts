import { defineNitroPlugin } from '#imports';
import { serveTunnelIntegration } from '@mytracelight/cloudflare';
import { mytracelightCloudflareNitroPlugin } from '@mytracelight/nuxt/module/plugins';

export default defineNitroPlugin(
  mytracelightCloudflareNitroPlugin({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [serveTunnelIntegration()],
    tracesSampleRate: 1,
  }),
);
