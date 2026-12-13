import * as MyTraceLight from '@mytracelight/nuxt';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [MyTraceLight.browserTracingIntegration(), MyTraceLight.vueIntegration({ tracingOptions: { timeout: 500 } })],
  tracesSampleRate: 1,
});
