import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
  tracesSampleRate: 1,
});

MyTraceLight.startSpan({ name: 'parent' }, () => {
  for (let i = 0; i < 5000; i++) {
    MyTraceLight.startInactiveSpan({ name: `child ${i}` }).end();
  }
});
