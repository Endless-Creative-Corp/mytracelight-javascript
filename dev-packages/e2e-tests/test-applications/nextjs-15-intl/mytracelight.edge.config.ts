import * as MyTraceLight from '@mytracelight/nextjs';

MyTraceLight.init({
  environment: 'qa',
  dsn: process.env.MYTRACELIGHT_DSN,
  tunnel: `http://localhost:3031/`,
  tracesSampleRate: 1.0,
});
