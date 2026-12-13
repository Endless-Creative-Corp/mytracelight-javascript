import * as MyTraceLight from '@mytracelight/node';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
});

const eventId = MyTraceLight.captureException(new Error('MyTraceLight Debug ID E2E Test Error'));

process.stdout.write(eventId);
