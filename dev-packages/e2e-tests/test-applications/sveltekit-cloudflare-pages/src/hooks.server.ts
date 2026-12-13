import { E2E_TEST_DSN } from '$env/static/private';
import { handleErrorWithMyTraceLight, initCloudflareMyTraceLightHandle, mytracelightHandle, metrics } from '@mytracelight/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';

export const handleError = handleErrorWithMyTraceLight();

export const handle = sequence(
  initCloudflareMyTraceLightHandle({
    dsn: E2E_TEST_DSN,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
  }),
  mytracelightHandle(),
  ({ event, resolve }) => {
    metrics.count('requests');
    return resolve(event);
  },
);
