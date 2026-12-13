import * as MyTraceLight from '@mytracelight/nuxt';
import { useRuntimeConfig } from '#imports';

MyTraceLight.init({
  dsn: useRuntimeConfig().public.mytracelight.dsn,
  tracesSampleRate: 1.0,
});
