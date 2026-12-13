// This file configures the initialization of MyTraceLight on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.mytracelight.my.id/platforms/javascript/guides/nextjs/

import * as MyTraceLight from '@mytracelight/nextjs';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  environment: 'qa', // dynamic sampling bias to keep transactions
  tracesSampleRate: 1,
  tunnel: 'http://localhost:3031/', // proxy server
  transportOptions: {
    // We expect the app to send a lot of events in a short time
    bufferSize: 1000,
  },
});
