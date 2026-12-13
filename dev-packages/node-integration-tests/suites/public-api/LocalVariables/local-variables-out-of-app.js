const MyTraceLight = require('@mytracelight/node');
const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const { waitForLocalVariables } = require('./wait-for-local-variables');

const externalFunctionFile = require.resolve('./node_modules/out-of-app-function.js');

const { out_of_app_function } = require(externalFunctionFile);

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
  includeLocalVariables: true,
  integrations: [
    MyTraceLight.localVariablesIntegration({
      includeOutOfAppFrames: true,
    }),
  ],
});

function in_app_function() {
  const inAppVar = 'in app value';
  out_of_app_function(`${inAppVar} modified value`);
}

void (async () => {
  await waitForLocalVariables();

  try {
    in_app_function();
  } catch (e) {
    MyTraceLight.captureException(e);
    await MyTraceLight.flush();
  }
})();
