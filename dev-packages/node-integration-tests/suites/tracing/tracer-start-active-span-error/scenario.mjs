import * as MyTraceLight from '@mytracelight/node';

const tracer = MyTraceLight.getClient().tracer;

async function run() {
  await tracer.startActiveSpan('test span name', async span => {
    try {
      throw new Error('Test error from tracer.startActiveSpan');
    } finally {
      span.end();
    }
  });
}

run();
