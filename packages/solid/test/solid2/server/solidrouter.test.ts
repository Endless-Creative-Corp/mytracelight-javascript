import {
  HTTP_REQUEST_METHOD,
  HTTP_ROUTE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_PATH,
  URL_PATH_PARAMETER_KEY_BASE,
} from '@mytracelight/conventions/attributes';
import { HTTP_SERVER } from '@mytracelight/conventions/op';
import type { Span } from '@mytracelight/core';
import {
  createTransport,
  getCurrentScope,
  getIsolationScope,
  setCurrentClient,
  spanToJSON,
  startSpan,
  withIsolationScope,
} from '@mytracelight/core';
import { NodeClient } from '@mytracelight/node';
import { createRouter } from '@solidjs/router';
import { renderToString } from '@solidjs/web';
import { createComponent } from 'solid-js';
import { beforeEach, describe, expect, it } from 'vitest';
import { withMyTraceLightRouterRouting } from '../../../src/solid2/solidrouter';

const routes = [
  { path: '/', component: () => 'Home' },
  { path: '/user/:id', component: () => 'User' },
];

function renderAt(url: string, op: string): { span: Span; transactionName: string | undefined; html: string } {
  const Router = withMyTraceLightRouterRouting(createRouter({ routes }));

  // Like the HTTP integration, each request runs in an isolation scope of its own.
  return withIsolationScope(() =>
    startSpan({ name: 'GET', op, forceTransaction: true }, span => {
      const html = renderToString(() => createComponent(Router, { url }));
      return { span, transactionName: getIsolationScope().getScopeData().transactionName, html };
    }),
  );
}

describe('withMyTraceLightRouterRouting (server)', () => {
  beforeEach(() => {
    getCurrentScope().setClient(undefined);
    const client = new NodeClient({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      tracesSampleRate: 1,
      integrations: [],
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
    });
    setCurrentClient(client);
    client.init();
  });

  it('renders the matched route on the server', () => {
    const { html } = renderAt('http://localhost/user/5', HTTP_SERVER);

    expect(html).toContain('User');
  });

  it('names the http.server span after the matched route', () => {
    const { span, transactionName } = renderAt('http://localhost/user/5', HTTP_SERVER);

    expect(spanToJSON(span).name).toBe('GET /user/:id');
    expect(spanToJSON(span).attributes).toMatchObject({
      [HTTP_ROUTE]: '/user/:id',
      [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
      [`${URL_PATH_PARAMETER_KEY_BASE}.id`]: '5',
    });
    expect(transactionName).toBe('GET /user/:id');
  });

  it('names the http.server span as soon as it starts, before the page renders', () => {
    withMyTraceLightRouterRouting(createRouter({ routes }));

    const atStart = withIsolationScope(() =>
      startSpan(
        {
          name: 'GET',
          forceTransaction: true,
          attributes: { [MYTRACELIGHT_OP]: HTTP_SERVER, [URL_PATH]: '/user/7', [HTTP_REQUEST_METHOD]: 'POST' },
        },
        span => ({
          name: spanToJSON(span).name,
          transactionName: getIsolationScope().getScopeData().transactionName,
        }),
      ),
    );

    // Errors before the render, e.g. in middleware, carry the route name too.
    expect(atStart).toEqual({ name: 'POST /user/:id', transactionName: 'POST /user/:id' });
  });

  it('names the root route `/`', () => {
    const { span } = renderAt('http://localhost/', HTTP_SERVER);

    expect(spanToJSON(span).name).toBe('GET /');
    expect(spanToJSON(span).attributes?.[HTTP_ROUTE]).toBe('/');
  });

  it('leaves the span alone when no route matches', () => {
    const { span } = renderAt('http://localhost/missing', HTTP_SERVER);

    expect(spanToJSON(span).name).toBe('GET');
  });

  it('sets the route as the transaction name without tracing', () => {
    getCurrentScope().setClient(undefined);
    const client = new NodeClient({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      integrations: [],
      transport: () => createTransport({ recordDroppedEvent: () => undefined }, _ => Promise.resolve({})),
      stackParser: () => [],
    });
    setCurrentClient(client);
    client.init();

    const Router = withMyTraceLightRouterRouting(createRouter({ routes }));
    const transactionName = withIsolationScope(isolationScope => {
      // Like the HTTP integration, which names the request after its raw path.
      isolationScope.setTransactionName('GET /user/5');
      renderToString(() => createComponent(Router, { url: 'http://localhost/user/5' }));
      return isolationScope.getScopeData().transactionName;
    });

    expect(transactionName).toBe('GET /user/:id');
  });

  it('leaves spans other than http.server alone', () => {
    const { span } = renderAt('http://localhost/user/5', 'function');

    expect(spanToJSON(span).name).toBe('GET');
  });
});
