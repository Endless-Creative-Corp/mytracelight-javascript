import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = {
  ...MyTraceLight,
  // Ensure this is _not_ set
  httpClientIntegration: undefined,
};

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
});
