import { E2E_TEST_DSN } from '$app/env/private';
import { handleErrorWithMyTraceLight, initCloudflareMyTraceLightHandle, mytracelightHandle } from '@mytracelight/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';

// not logging anything to console to avoid noise in the test output
export const handleError = handleErrorWithMyTraceLight(() => {});

export const handle = sequence(
  initCloudflareMyTraceLightHandle({
    environment: 'qa', // dynamic sampling bias to keep spans
    dsn: E2E_TEST_DSN,
    debug: !!process.env.DEBUG,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
  }),
  mytracelightHandle(),
);
