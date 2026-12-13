const MyTraceLight = require('@mytracelight/node');
const { eventLoopBlockIntegration } = require('@mytracelight/node-native');

function configureMyTraceLight() {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '1.0',
    debug: true,
    integrations: [eventLoopBlockIntegration()],
  });
}

async function main() {
  configureMyTraceLight();
  await new Promise(resolve => setTimeout(resolve, 1000));
  process.exit(0);
}

main();
