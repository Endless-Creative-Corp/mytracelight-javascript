import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN?: string;
  COUNTER: DurableObjectNamespace<Counter>;
}

export class Counter {
  #count = 0;

  increment(): number {
    return ++this.#count;
  }
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
  }),
  {
    async fetch(_request, env) {
      const stub = env.COUNTER.get(env.COUNTER.idFromName('counter'));
      return new Response(String(await stub.increment()));
    },
  } satisfies ExportedHandler<Env>,
);
