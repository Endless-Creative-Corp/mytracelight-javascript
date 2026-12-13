import * as MyTraceLight from '@mytracelight/nuxt';
import { useRuntimeConfig } from '#imports';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: useRuntimeConfig().public.mytracelight.dsn,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.vueIntegration({
      tracingOptions: {
        timeout: 500,
        trackComponents: true,
      },
    }),
  ],
});
