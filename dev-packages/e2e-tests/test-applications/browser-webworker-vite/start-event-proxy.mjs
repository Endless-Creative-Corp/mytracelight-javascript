import { startEventProxyServer } from '@mytracelight-internal/test-utils';

startEventProxyServer({
  port: 3031,
  proxyServerName: 'browser-webworker-vite',
});
