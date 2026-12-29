import type { Span } from '@mytracelight/core';
import { addChildSpanToSpan, GLOBAL_OBJ, MyTraceLightSpan, spanToJSON } from '@mytracelight/core';
import { HTTP_METHOD, HTTP_TARGET, MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import type * as VercelEdgeModule from '@mytracelight/vercel-edge';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ATTR_NEXT_SPAN_TYPE } from '../../src/common/nextSpanAttributes';

const globalWithInjectedValues = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  _mytracelightRewriteFramesDistDir: string;
  _mytracelightRouteManifest?: string;
};

// normally this is set as part of the build process, so mock it here
globalWithInjectedValues._mytracelightRewriteFramesDistDir = '.next';

let spanStartHandler: ((span: Span) => void) | undefined;

vi.mock('@mytracelight/vercel-edge', async () => {
  const actual = (await vi.importActual('@mytracelight/vercel-edge')) as typeof VercelEdgeModule;
  return {
    ...actual,
    init: vi.fn(() => ({
      on: (hook: string, cb: unknown) => {
        if (hook === 'spanStart') {
          spanStartHandler = cb as (span: Span) => void;
        }
      },
      getOptions: () => ({}),
    })),
  };
});

const { init } = await import('../../src/edge');

describe('edge spanStart handler', () => {
  beforeEach(() => {
    init({});
    globalWithInjectedValues._mytracelightRouteManifest = JSON.stringify({
      staticRoutes: [],
      dynamicRoutes: [{ path: '/users/:id', regex: '^/users/([^/]+)$', paramNames: ['id'] }],
    });
  });

  afterEach(() => {
    globalWithInjectedValues._mytracelightRouteManifest = undefined;
    vi.clearAllMocks();
  });

  it.each(['Middleware.execute', 'Next.request'])('names a %s root span after the route at its start', spanType => {
    const span = new MyTraceLightSpan({
      name: 'middleware GET',
      attributes: { [ATTR_NEXT_SPAN_TYPE]: spanType, [HTTP_METHOD]: 'GET', [HTTP_TARGET]: '/users/123?tab=posts' },
    });

    spanStartHandler!(span);

    expect(spanToJSON(span).name).toBe('middleware GET /users/[id]');
    expect(spanToJSON(span).attributes?.[MYTRACELIGHT_SEGMENT_NAME_SOURCE]).toBe('route');
  });

  it('does not name a middleware span that is not the root span', () => {
    const rootSpan = new MyTraceLightSpan({
      name: 'GET',
      attributes: { [ATTR_NEXT_SPAN_TYPE]: 'BaseServer.handleRequest' },
    });
    const span = new MyTraceLightSpan({
      name: 'middleware GET',
      attributes: { [ATTR_NEXT_SPAN_TYPE]: 'Middleware.execute', [HTTP_METHOD]: 'GET', [HTTP_TARGET]: '/users/123' },
    });
    addChildSpanToSpan(rootSpan, span);

    spanStartHandler!(span);

    expect(spanToJSON(span).name).toBe('middleware GET');
  });
});
