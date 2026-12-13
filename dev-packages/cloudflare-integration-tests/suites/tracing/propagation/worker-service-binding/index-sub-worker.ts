import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

const myWorker = {
  async fetch(_request: Request) {
    return new Response('Hello from another worker!');
  },
};

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
  }),
  myWorker,
);
