import * as MyTraceLight from '@mytracelight/node';

async function run() {
  // Wrap in span that is not sampled
  await MyTraceLight.startSpan({ name: 'outer' }, async () => {
    await fetch(`${process.env.SERVER_URL}/api/v0`).then(res => res.text());
    await fetch(`${process.env.SERVER_URL}/api/v1`).then(res => res.text());
    await fetch(`${process.env.SERVER_URL}/api/v2`).then(res => res.text());
    await fetch(`${process.env.SERVER_URL}/api/v3`).then(res => res.text());
  });

  MyTraceLight.captureException(new Error('foo'));
}

run();
