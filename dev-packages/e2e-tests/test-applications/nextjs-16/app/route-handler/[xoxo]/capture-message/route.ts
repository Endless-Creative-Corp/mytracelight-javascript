import * as MyTraceLight from '@mytracelight/nextjs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  MyTraceLight.captureMessage('route-handler-message');
  return NextResponse.json({ message: 'Message captured' });
}
