import * as MyTraceLight from '@mytracelight/nextjs';
import { MYTRACELIGHT_DSN } from './mytracelight-dsn';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: MYTRACELIGHT_DSN,
  // The other variants use the tunnelRoute of withMyTraceLightConfig
  tunnel: process.env.NEXT_PUBLIC_E2E_TEST_TUNNEL_MODE === 'managed' ? true : undefined,
  tracesSampleRate: 1.0,
});

export const onRouterTransitionStart = MyTraceLight.captureRouterTransitionStart;
