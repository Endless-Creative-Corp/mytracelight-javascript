const MyTraceLight = require('@mytracelight/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

process.on('uncaughtException', () => {
  // do nothing - this will prevent the Error below from closing this process before the timeout resolves
});

expectProcessToExit();

throw new Error();
