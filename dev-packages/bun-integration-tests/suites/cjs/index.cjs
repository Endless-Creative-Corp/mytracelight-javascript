const MyTraceLight = require('@mytracelight/bun');
const { sendPortToRunner } = require('@mytracelight-internal/node-integration-tests');

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  tracesSampleRate: 1.0,
});

const server = Bun.serve({
  port: 0,
  fetch() {
    throw new Error('This is a test error from a CommonJS Bun app');
  },
  error() {
    return new Response('Internal Server Error', { status: 500 });
  },
});

sendPortToRunner(server.port);
