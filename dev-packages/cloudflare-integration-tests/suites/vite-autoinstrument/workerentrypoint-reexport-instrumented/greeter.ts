import * as MyTraceLight from '@mytracelight/cloudflare';
import { WorkerEntrypoint } from 'cloudflare:workers';

interface Env {
  MYTRACELIGHT_DSN: string;
}

class GreeterImpl extends WorkerEntrypoint<Env> {
  async fetch(): Promise<Response> {
    return new Response('Hello from the entrypoint');
  }
}

// Manually instrumented here, in a module separate from the worker entry, which
// only imports and re-exports the wrapped class.
export const GreeterEntrypoint = MyTraceLight.withMyTraceLight(
  (env: Env) => ({ dsn: env.MYTRACELIGHT_DSN, tracesSampleRate: 1.0 }),
  GreeterImpl,
);
