import * as MyTraceLight from '@mytracelight/nuxt';
import { usePinia, useRuntimeConfig } from '#imports';

MyTraceLight.init({
  traceLifecycle: useRuntimeConfig().public.traceLifecycle === 'static' ? 'static' : undefined,
  dsn: useRuntimeConfig().public.mytracelight.dsn,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.piniaIntegration(usePinia(), {
      actionTransformer: action => `${action}.transformed`,
      stateTransformer: state => ({
        transformed: true,
        ...state,
      }),
    }),
    MyTraceLight.vueIntegration({
      tracingOptions: {
        timeout: 500,
        trackComponents: true,
      },
    }),
  ],
});
