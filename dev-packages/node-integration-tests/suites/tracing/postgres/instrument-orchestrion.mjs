// Channel-based (orchestrion diagnostics-channel) instrumentation is the default. Because this file
// is loaded (via `--import`) before the scenario imports `pg`, `MyTraceLight.init()` synchronously
// installs the channel-injection hooks.
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});
