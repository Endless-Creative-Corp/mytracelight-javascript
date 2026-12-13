import * as MyTraceLight from '@mytracelight/solidstart';
import { mount, StartClient } from '@solidjs/start/client';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1,
});

mount(() => <StartClient />, document.getElementById('app')!);
