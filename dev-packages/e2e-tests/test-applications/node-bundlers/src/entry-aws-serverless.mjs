// Bundled entrypoint, run directly with `node` (no `--import` runtime hook). `MyTraceLight.init` runs
// first so the instrumentation's channel subscriber is ready, then the workload is imported and run.
// Same as `entry.mjs`, but with the SDK imported from `@mytracelight/aws-serverless`, which is how a Lambda
// project that bundles with esbuild (CDK, SAM, Serverless Framework) would use it.
import { writeFileSync } from 'node:fs';
import * as MyTraceLight from '@mytracelight/aws-serverless';

async function main() {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    tracesSampleRate: 1,
    // `@mytracelight/aws-serverless` leaves the performance integrations out by default, so the one
    // that subscribes to the graphql channel has to be added for the spans to show up.
    integrations: [MyTraceLight.graphqlIntegration()],
    // Isolate the build-time path: with the runtime hook off, the bundler plugin is the only possible
    // injector, so a `plain` (no-plugin) build is a true negative.
    enableRuntimeChannelInjection: false,
    // Hermetic — never hit the network.
    transport: () => ({ send: () => Promise.resolve({}), flush: () => Promise.resolve(true) }),
  });

  const spans = [];
  MyTraceLight.getClient()?.on('spanEnd', span => {
    const json = MyTraceLight.spanToJSON(span);
    spans.push({ name: json.name, origin: json.attributes?.['mytracelight.origin'] });
  });

  const { runWorkload } = await import('./app.mjs');

  let result;
  await MyTraceLight.startSpan({ name: 'workload' }, async () => {
    result = await runWorkload();
  });

  await MyTraceLight.flush(2000);

  const resultFile = process.env.MYTRACELIGHT_E2E_RESULT_FILE;
  if (!resultFile) {
    throw new Error('MYTRACELIGHT_E2E_RESULT_FILE is required (assertBundlerInstrumentation sets it).');
  }
  writeFileSync(resultFile, JSON.stringify({ result, spans }));
  process.exit(0);
}

void main();
