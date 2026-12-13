import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

window._errorCount = 0;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  ignoreErrors: ['ignoreErrorTest'],
  beforeSend: event => {
    window._errorCount++;
    return event;
  },
});
