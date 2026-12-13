import * as MyTraceLight from '@mytracelight/react-router';

export async function loader() {
  await MyTraceLight.flush(2000);
  return new Response(null, { status: 204 });
}
