const MyTraceLight = require('@mytracelight/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.onUnhandledRejectionIntegration({
      // Use default mode: 'warn' - integration is active but should ignore CustomIgnoredError
      ignore: [{ name: 'CustomIgnoredError' }],
    }),
  ],
});

// Create a custom error that should be ignored
class CustomIgnoredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CustomIgnoredError';
  }
}

expectProcessToExit();

// This should be ignored by the custom ignore matcher and not produce a warning
Promise.reject(new CustomIgnoredError('This error should be ignored'));
