import * as MyTraceLight from '@mytracelight/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./mytracelight.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./mytracelight.edge.config');
  }
}

export const onRequestError = MyTraceLight.captureRequestError;
