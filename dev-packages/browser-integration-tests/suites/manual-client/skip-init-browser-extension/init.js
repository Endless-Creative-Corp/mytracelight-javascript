import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// We mock this here to simulate a Firefox/Safari browser extension
window.browser = { runtime: { id: 'mock-extension-id' } };

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});
