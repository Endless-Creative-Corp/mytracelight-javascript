import * as MyTraceLight from '@mytracelight/nextjs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  MyTraceLight.captureException(new Error('route-handler-capture-exception'));
  return NextResponse.json({ message: 'Exception captured' });
}
