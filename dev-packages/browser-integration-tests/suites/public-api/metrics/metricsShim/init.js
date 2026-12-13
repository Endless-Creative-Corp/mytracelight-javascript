import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

// These should not actually work, but still not error out
MyTraceLight.metrics.count('test.counter', 1);
MyTraceLight.metrics.gauge('test.gauge', 42);
MyTraceLight.metrics.distribution('test.distribution', 200);
