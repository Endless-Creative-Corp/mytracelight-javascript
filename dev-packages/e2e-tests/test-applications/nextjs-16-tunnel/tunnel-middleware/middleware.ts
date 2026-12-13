import * as MyTraceLight from '@mytracelight/nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const tunnelResponse = MyTraceLight.handleTunnelRequestIfMatched(request);
  if (tunnelResponse) {
    return tunnelResponse;
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/:path*',
};
