import * as MyTraceLight from '@mytracelight/node';
import { sendPortToRunner } from '@mytracelight-internal/node-integration-tests';
import Koa from 'koa';

MyTraceLight.init({ dsn: process.env.MYTRACELIGHT_DSN });

const app = new Koa();

app.use(async (ctx, next) => {
  const tunnelResponse = MyTraceLight.handleTunnelRequestIfMatched(ctx.req, ctx.res);
  if (tunnelResponse) {
    await tunnelResponse;
    return;
  }

  await next();
});

app.use(ctx => {
  // `/done` is the test's last request, so the runner only stops the scenario after every check.
  if (ctx.path === '/done') {
    MyTraceLight.captureMessage('done');
  }
  ctx.body = ctx.path === '/dsn' ? process.env.MYTRACELIGHT_DSN : 'app';
});

const server = app.listen(0, () => {
  sendPortToRunner(server.address().port);
});
