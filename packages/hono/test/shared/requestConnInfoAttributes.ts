import * as MyTraceLightCore from '@mytracelight/core';
import { Hono, type MiddlewareHandler } from 'hono';
import { vi } from 'vitest';

/** Sends a request through `middleware` in a root span, with `userInfo` on, and returns the span attributes. */
export async function requestConnInfoAttributes(
  middleware: MiddlewareHandler,
  { env, headers }: { env?: unknown; headers?: Record<string, string> },
): Promise<Record<string, unknown>> {
  const app = new Hono();
  app.use(middleware);
  app.get('/', c => c.text('ok'));

  const fakeClient = { getDataCollectionOptions: () => ({ userInfo: true }) };
  const getClientSpy = vi.spyOn(MyTraceLightCore, 'getClient').mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);
  const rootSpan = new MyTraceLightCore.MyTraceLightSpan({ name: 'GET /' });

  try {
    await MyTraceLightCore.withActiveSpan(rootSpan, () => app.request('/', { headers }, env));
  } finally {
    getClientSpy.mockRestore();
  }

  return MyTraceLightCore.spanToJSON(rootSpan).attributes ?? {};
}
