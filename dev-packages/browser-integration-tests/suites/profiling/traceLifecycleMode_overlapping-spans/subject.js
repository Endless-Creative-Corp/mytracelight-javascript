import * as MyTraceLight from '@mytracelight/browser';
import { browserProfilingIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

const client = MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [browserProfilingIntegration()],
  tracesSampleRate: 1,
  profileSessionSampleRate: 1,
  profileLifecycle: 'trace',
});

function largeSum(amount) {
  let sum = 0;
  for (let i = 0; i < amount; i++) {
    sum += Math.sqrt(i) * Math.sin(i);
  }
}

function fibonacci(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci(n - 1) + fibonacci(n - 2);
}

let firstSpan;

MyTraceLight.startSpanManual({ name: 'root-largeSum-1', parentSpan: null, forceTransaction: true }, span => {
  // Enough iterations that largeSum stays on-stack across several profiler ticks (10ms interval); otherwise sampling can miss it entirely.
  largeSum(2_500_000);
  firstSpan = span;
});

await MyTraceLight.startSpanManual({ name: 'root-fibonacci-2', parentSpan: null, forceTransaction: true }, async span => {
  fibonacci(40);

  MyTraceLight.startSpan({ name: 'child-fibonacci', parentSpan: span }, childSpan => {
    console.log('child span');
  });

  // Profiler uses a 10ms sample interval — wait long enough for multiple ticks
  await new Promise(resolve => setTimeout(resolve, 40));
  span.end();
});

await new Promise(r => setTimeout(r, 40));

firstSpan.end();

await client?.flush(5000);
