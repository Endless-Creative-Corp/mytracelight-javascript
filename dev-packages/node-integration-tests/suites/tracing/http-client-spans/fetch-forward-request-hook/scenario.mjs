import * as MyTraceLight from '@mytracelight/node';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.startSpan({ name: 'test_transaction' }, async () => {
  await fetch(`${process.env.SERVER_URL}/api/v0`);
  await fetch(`${process.env.SERVER_URL}/api/v1`);
});
