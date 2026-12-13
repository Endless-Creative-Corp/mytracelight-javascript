import * as MyTraceLight from '@mytracelight/nextjs';

MyTraceLight.init({
  environment: 'qa',
  dsn: process.env.NEXT_PUBLIC_E2E_TEST_DSN,
  tunnel: `http://localhost:3031/`,
  tracesSampleRate: 1.0,
});

export const onRouterTransitionStart = MyTraceLight.captureRouterTransitionStart;
