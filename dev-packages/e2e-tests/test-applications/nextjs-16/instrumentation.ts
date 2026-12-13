import * as MyTraceLight from '@mytracelight/nextjs';
// Regression guard for https://github.com/getsentry/sentry-javascript/issues/21317:
import { pinoIntegration } from '@mytracelight/nextjs';

void pinoIntegration;

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./mytracelight.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./mytracelight.edge.config');
  }
}

export const onRequestError = MyTraceLight.captureRequestError;
