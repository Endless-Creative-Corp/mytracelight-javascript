import { MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  environment: 'production',
  tracesSampleRate: 1,
});

MyTraceLight.setUser({ id: 'user123' });

MyTraceLight.addEventProcessor(event => {
  event.transaction = 'testTransactionDSC';
  return event;
});

MyTraceLight.getActiveSpan().setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'custom');
