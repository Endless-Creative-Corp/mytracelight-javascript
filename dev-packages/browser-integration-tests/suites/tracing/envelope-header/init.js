import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: [/.*/],
  environment: 'production',
  tracesSampleRate: 1,
});

const scope = MyTraceLight.getCurrentScope();
scope.setUser({ id: 'user123' });
scope.addEventProcessor(event => {
  event.transaction = 'testTransactionDSC';
  return event;
});
