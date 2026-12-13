import * as MyTraceLight from '@mytracelight/browser';
import { interactionsIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      enableLongTask: false,
    }),
    interactionsIntegration(),
    MyTraceLight.spotlightBrowserIntegration(),
  ],
  tracesSampleRate: 1,
});
