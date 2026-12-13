const MyTraceLight = require('@mytracelight/node');
const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const { waitForLocalVariables } = require('./wait-for-local-variables');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  includeLocalVariables: true,
  transport: loggingTransport,
});

process.on('uncaughtException', () => {
  // do nothing - this will prevent the Error below from closing this process
});

// Testing GraphQL resolver: https://github.com/getsentry/sentry-javascript/issues/16701
const resolvers = {
  Query: {
    testMyTraceLight: args => {
      try {
        args.foo.map(x => x);
        return true;
      } catch (error) {
        MyTraceLight.captureException(error);
        return false;
      }
    },
  },
};

function regularFunction() {
  resolvers.Query.testMyTraceLight({ foo: undefined });
}

void (async () => {
  await waitForLocalVariables();

  regularFunction();
})();
