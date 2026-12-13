const MyTraceLight = require('@mytracelight/node');
const { expectProcessToExit } = require('../../../utils/expect-process-to-exit');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

expectProcessToExit();

Promise.reject(new Error('test rejection'));
