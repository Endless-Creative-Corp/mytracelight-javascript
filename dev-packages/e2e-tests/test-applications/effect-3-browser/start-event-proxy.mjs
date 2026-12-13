import { startEventProxyServer } from '@mytracelight-internal/test-utils';

startEventProxyServer({
  port: 3031,
  proxyServerName: 'effect-3-browser',
});
