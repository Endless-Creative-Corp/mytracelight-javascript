// Add measure before SDK initializes
import * as MyTraceLight from '@mytracelight/browser';
import { userTimingIntegration } from '@mytracelight/browser';

const end = performance.now();
performance.measure('Next.js-before-hydration', {
  duration: 1000,
  end,
});

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), userTimingIntegration()],
  tracesSampleRate: 1,
});
