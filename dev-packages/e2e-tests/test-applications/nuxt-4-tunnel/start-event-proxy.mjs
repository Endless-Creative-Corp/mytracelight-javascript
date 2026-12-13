import { startEventProxyServer } from '@mytracelight-internal/test-utils';

startEventProxyServer({
  port: 3031,
  proxyServerName: 'nuxt-4-tunnel',
});
