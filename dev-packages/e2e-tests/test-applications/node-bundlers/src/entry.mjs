// Bundled entrypoint, run directly with `node` (no `--import` runtime hook). `MyTraceLight.init` runs
// first so the instrumentation's channel subscriber is ready, then the workload is imported and run.
// Spans are collected via the `spanEnd` hook (transport- and trace-lifecycle-independent) and written
// to the file named by `MYTRACELIGHT_E2E_RESULT_FILE` for `assert.mjs` to read back. The workload's return
// value rides along as `result` so the assertion can check it without knowing what the workload does.
//
// The body is an async function rather than top-level await so the same source bundles to both ESM
// and CommonJS (esbuild emits CJS for a node target, which disallows top-level await).
import { writeFileSync } from 'node:fs';
import * as MyTraceLight from '@mytracelight/node';

async function main() {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    tracesSampleRate: 1,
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
  // Write synchronously so the payload is fully flushed before `process.exit`. `console.log` + exit
  // can truncate or EPIPE when stdout is a pipe (the exit lands before the buffered write drains).
  writeFileSync(resultFile, JSON.stringify({ result, spans }));
  process.exit(0);
}

void main();
