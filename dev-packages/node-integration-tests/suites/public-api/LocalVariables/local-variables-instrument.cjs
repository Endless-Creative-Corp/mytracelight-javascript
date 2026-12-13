const MyTraceLight = require('@mytracelight/node');
const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  includeLocalVariables: true,
  transport: loggingTransport,
});
