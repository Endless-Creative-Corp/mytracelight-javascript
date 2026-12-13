import * as MyTraceLight from '@mytracelight/node';
import { waitForDebuggerReady } from '@mytracelight-internal/test-utils';

setTimeout(() => {
  process.exit();
}, 10000);

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  integrations: [MyTraceLight.anrIntegration({ captureStackTrace: true, anrThreshold: 100 })],
});

MyTraceLight.setUser({ email: 'person@home.com' });
MyTraceLight.addBreadcrumb({ message: 'important message!' });

function longWork() {
  let n = 1;
  for (let i = 0; i < 2000000000; i++) {
    n = (n * 1103515245 + 12345) % 2147483648;
  }
  return n;
}

waitForDebuggerReady(() => {
  longWork();
});
