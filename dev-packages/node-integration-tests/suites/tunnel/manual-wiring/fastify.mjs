import * as MyTraceLight from '@mytracelight/node';
import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import Fastify from 'fastify';

MyTraceLight.init({ dsn: process.env.MYTRACELIGHT_DSN });

const app = Fastify();

app.addHook('onRequest', async (request, reply) => {
  const tunnelResponse = MyTraceLight.handleTunnelRequestIfMatched(request.raw, reply.raw);
  if (tunnelResponse) {
    await tunnelResponse;
    return reply;
  }
});

app.get('/dsn', async () => process.env.MYTRACELIGHT_DSN);

// The test's last request, so the runner only stops the scenario after every check.
app.get('/done', async () => {
  MyTraceLight.captureMessage('done');
  return 'ok';
});

app.listen({ port: 0 }).then(() => {
  sendPortToRunner(app.server.address().port);
});
