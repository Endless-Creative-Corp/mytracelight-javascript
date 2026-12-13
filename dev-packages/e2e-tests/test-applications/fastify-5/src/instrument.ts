import * as MyTraceLight from '@mytracelight/node';
import { shouldHandleError } from './shouldHandleError';

// We wrap console.warn to find out if a warning is incorrectly logged
console.warn = new Proxy(console.warn, {
  apply: function (target, thisArg, argumentsList) {
    const msg = argumentsList[0];
    if (typeof msg === 'string' && msg.startsWith('[MyTraceLight]')) {
      console.error(`MyTraceLight warning was triggered: ${msg}`);
      process.exit(1);
    }

    return target.apply(thisArg, argumentsList);
  },
});

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
  integrations: [MyTraceLight.fastifyIntegration({ shouldHandleError })],
  tracesSampleRate: 1,
  tunnel: 'http://localhost:3031/', // proxy server
  tracePropagationTargets: ['http://localhost:3030', '/external-allowed'],
});
