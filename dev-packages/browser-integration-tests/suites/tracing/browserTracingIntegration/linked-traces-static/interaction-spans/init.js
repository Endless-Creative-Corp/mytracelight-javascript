import * as MyTraceLight from '@mytracelight/browser';
import { interactionsIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1,
  integrations: [MyTraceLight.browserTracingIntegration(), interactionsIntegration()],
});
