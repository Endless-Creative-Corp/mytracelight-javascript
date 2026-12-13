import * as MyTraceLight from '@mytracelight/browser';

// So we can use this in subject.js
// We specifically DO NOT set this on window.MyTraceLight as we want to test a non-CDN bundle environment,
// where window.MyTraceLight is usually not available
window._testMyTraceLight = { ...MyTraceLight };

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
});
