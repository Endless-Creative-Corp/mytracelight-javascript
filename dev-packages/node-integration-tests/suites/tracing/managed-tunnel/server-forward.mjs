import * as MyTraceLight from '@mytracelight/node';
import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import http from 'http';

const server = http.createServer((request, response) => {
  if (!MyTraceLight.handleTunnelRequestIfMatched(request, response)) {
    response.end('app');
  }
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
