import * as MyTraceLight from '@mytracelight/remix';
import process from 'process';

MyTraceLight.init({
  tracesSampleRate: 1.0, // Capture 100% of the transactions, reduce in production!
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
  tunnel: 'http://localhost:3031/', // proxy server
  captureActionFormDataKeys: {
    file: true,
    text: true,
  },
});
