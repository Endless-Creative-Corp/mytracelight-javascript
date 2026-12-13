import * as MyTraceLight from '@mytracelight/node';
import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import http from 'http';

const server = http.createServer((request, response) => {
  // Middleware that tags the request's user, run here on the tunnel request the app answers itself.
  if (request.method === 'POST') {
    MyTraceLight.setUser({ id: 'tunnel-user' });
    response.end('app');
    return;
  }

  MyTraceLight.captureException(new Error('after tunnel'));
  response.end('app');
});

server.listen(0, () => {
  sendPortToRunner(server.address().port);
});
