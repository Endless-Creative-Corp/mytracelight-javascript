import * as MyTraceLight from '@mytracelight/browser';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
});

window.MyTraceLight = {
  ...MyTraceLight,
  // Ensure this is _not_ set
  moduleMetadataIntegration: undefined,
};
