import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampler: ({ attributes }) => {
    return attributes?.['mytracelight.op'] === 'custom.op' ? 1 : 0;
  },
});
