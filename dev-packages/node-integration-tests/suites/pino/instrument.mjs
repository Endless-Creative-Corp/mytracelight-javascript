import * as MyTraceLight from '@mytracelight/node';

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.pinoIntegration({ error: { levels: ['error', 'fatal'] } })],
});
