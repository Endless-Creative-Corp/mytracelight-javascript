import * as MyTraceLight from '@mytracelight/node';
import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import http2 from 'http2';

MyTraceLight.init({ dsn: process.env.MYTRACELIGHT_DSN });

const server = http2.createServer((request, response) => {
  if (request.url === '/dsn') {
    response.end(process.env.MYTRACELIGHT_DSN);
    return;
  }

  // The test's last request, so the runner only stops the scenario after every check.
  if (request.url === '/done') {
    MyTraceLight.captureMessage('done');
    response.end('ok');
    return;
  }

  if (!MyTraceLight.handleTunnelRequestIfMatched(request, response)) {
    response.end('app');
  }
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
