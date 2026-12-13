import * as MyTraceLight from '@mytracelight/sveltekit';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  tracesSampleRate: 1,
});

export const handleError = MyTraceLight.handleErrorWithMyTraceLight();
