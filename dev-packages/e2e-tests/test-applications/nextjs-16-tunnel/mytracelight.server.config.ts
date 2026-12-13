import * as MyTraceLight from '@mytracelight/nextjs';
import { MYTRACELIGHT_DSN } from './mytracelight-dsn';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: MYTRACELIGHT_DSN,
  // Serves the managed tunnel of the managed variants
  integrations: process.env.NEXT_PUBLIC_E2E_TEST_TUNNEL_MODE === 'managed' ? [MyTraceLight.serveTunnelIntegration()] : [],
  tracesSampleRate: 1.0,
  // debug: true,
});
