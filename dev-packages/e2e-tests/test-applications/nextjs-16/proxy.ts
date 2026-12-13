import { getDefaultIsolationScope } from '@mytracelight/core';
import * as MyTraceLight from '@mytracelight/nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  MyTraceLight.setTag('my-isolated-tag', true);
  MyTraceLight.setTag('my-global-scope-isolated-tag', getDefaultIsolationScope().getScopeData().tags['my-isolated-tag']); // We set this tag to be able to assert that the previously set tag has not leaked into the global isolation scope

  const isolationScope = MyTraceLight.getIsolationScope();
  // Marks this request's isolation scope so the route handler behind the proxy can check it did not leak there
  isolationScope.setContext('proxy-marker', { set: true });

  // Streamed spans carry no scope tags, so the tests read the isolation state from these attributes instead
  const activeSpan = MyTraceLight.getActiveSpan();
  if (activeSpan) {
    MyTraceLight.getRootSpan(activeSpan).setAttributes({
      'isolation_scope.is_default': isolationScope === getDefaultIsolationScope(),
      'isolation_scope.has_proxy_marker': 'proxy-marker' in isolationScope.getScopeData().contexts,
    });
  }

  if (request.headers.has('x-should-throw')) {
    throw new Error('Middleware Error');
  }

  if (request.headers.has('x-should-make-request')) {
    await fetch('http://localhost:3030/');
  }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: ['/api/endpoint-behind-middleware', '/api/endpoint-behind-faulty-middleware', '/page-behind-proxy/:id'],
};
