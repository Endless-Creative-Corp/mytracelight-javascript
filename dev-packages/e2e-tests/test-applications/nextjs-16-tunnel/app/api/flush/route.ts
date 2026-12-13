import * as MyTraceLight from '@mytracelight/nextjs';

// Sends all buffered spans of the server, so a test can wait for them.
export async function GET(): Promise<Response> {
  await MyTraceLight.flush();
  return new Response(null, { status: 204 });
}
