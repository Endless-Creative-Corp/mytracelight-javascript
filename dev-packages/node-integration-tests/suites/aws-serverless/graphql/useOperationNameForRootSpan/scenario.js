const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/aws-serverless');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.graphqlIntegration({ useOperationNameForRootSpan: true })],
  transport: loggingTransport,
});

async function run() {
  const apolloServer = require('./apollo-server')();

  await MyTraceLight.startSpan({ name: 'Test Transaction' }, async span => {
    // Ref: https://www.apollographql.com/docs/apollo-server/testing/testing/#testing-using-executeoperation
    await apolloServer.executeOperation({
      query: 'query GetHello {hello}',
    });

    setTimeout(() => {
      span.end();
      apolloServer.stop();
    }, 500);
  });
}

run();
