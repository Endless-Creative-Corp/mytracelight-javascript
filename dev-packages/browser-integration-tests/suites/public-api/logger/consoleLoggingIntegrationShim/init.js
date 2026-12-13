import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// consoleLoggingIntegration should not actually work, but still not error out
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1,
  integrations: [MyTraceLight.consoleLoggingIntegration()],
});
