import { DurableObject } from 'cloudflare:workers';

interface Env {
  MYTRACELIGHT_DSN: string;
  COUNTER: DurableObjectNamespace;
}

// Neither the Durable Object nor the default handler is manually wrapped. The
// `@mytracelight/cloudflare/vite` plugin's auto-instrumentation wraps both at build
// time — `Counter` via `instrumentDurableObjectWithMyTraceLight`, the default export
// via `withMyTraceLight`.
export class Counter extends DurableObject<Env> {
  async fetch(): Promise<Response> {
    const current = ((await this.ctx.storage.get<number>('count')) ?? 0) + 1;
    await this.ctx.storage.put('count', current);
    return Response.json({ count: current });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/increment') {
      const stub = env.COUNTER.get(env.COUNTER.idFromName('e2e'));
      return stub.fetch(new Request('https://do/increment'));
    }

    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
