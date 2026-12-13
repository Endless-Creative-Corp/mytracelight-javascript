import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

window.onErrorCalls = 0;
window.onerror = () => {
  window.onErrorCalls++;
};
