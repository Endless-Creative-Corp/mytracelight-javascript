import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// We mock this here to simulate a Chrome browser extension
window.chrome = { runtime: { id: 'mock-extension-id' } };

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  skipBrowserExtensionCheck: true,
});
