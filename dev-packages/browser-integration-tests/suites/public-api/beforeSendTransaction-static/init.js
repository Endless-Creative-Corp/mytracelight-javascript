import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  beforeSendTransaction: transactionEvent => {
    const op = transactionEvent.contexts.trace.op;
    if (op === 'pageload' || op === 'navigation') {
      // use whatever logic you want to set the name
      transactionEvent.transaction = 'customName';

      transactionEvent.transaction_info.source = 'route';
      transactionEvent.contexts.trace.data = {
        ...transactionEvent.contexts.trace.data,
        ['mytracelight.segment.name.source']: 'route',
      };
    }
    return transactionEvent;
  },
  tracesSampleRate: 1,
});
