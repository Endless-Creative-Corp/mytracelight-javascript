import { serveTunnelIntegration } from '@mytracelight/cloudflare';
import { mytracelightCloudflareNitroPlugin } from '@mytracelight/nuxt/module/plugins';
import { definePlugin } from 'nitro';

export default definePlugin(
  mytracelightCloudflareNitroPlugin({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [serveTunnelIntegration()],
    tracesSampleRate: 1,
  }),
);
