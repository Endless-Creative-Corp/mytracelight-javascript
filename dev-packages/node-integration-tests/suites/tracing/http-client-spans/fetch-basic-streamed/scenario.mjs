import * as MyTraceLight from '@mytracelight/node';

async function run() {
  await MyTraceLight.startSpan({ name: 'test_transaction' }, async () => {
    await fetch(`${process.env.SERVER_URL}/api/v0`);
  });

  await MyTraceLight.flush();
}

void run();
