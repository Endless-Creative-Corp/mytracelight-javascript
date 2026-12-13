import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import * as MyTraceLight from '@mytracelight/bun';

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
});

const server = Bun.serve({
  port: 0,
  fetch() {
    MyTraceLight.startSpan({ name: 'child-span' }, () => {
      // noop
    });
    return new Response('Hello from Bun!');
  },
});

sendPortToRunner(server.port!);
