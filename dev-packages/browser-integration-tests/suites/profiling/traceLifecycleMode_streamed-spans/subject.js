import * as MyTraceLight from '@mytracelight/browser';
import { browserProfilingIntegration, spanStreamingIntegration } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

const client = MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [spanStreamingIntegration(), browserProfilingIntegration()],
  tracesSampleRate: 1,
  traceLifecycle: 'stream',
  profileSessionSampleRate: 1,
  profileLifecycle: 'trace',
});

function fibonacci(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci(n - 1) + fibonacci(n - 2);
}

await MyTraceLight.startSpanManual({ name: 'root-fibonacci', parentSpan: null }, async span => {
  fibonacci(40);

  MyTraceLight.startSpan({ name: 'child-span-1', parentSpan: span }, () => {
    fibonacci(20);
  });

  MyTraceLight.startSpan({ name: 'child-span-2', parentSpan: span }, () => {
    fibonacci(20);
  });

  await new Promise(resolve => setTimeout(resolve, 40));
  span.end();
});

await client?.flush(5000);
