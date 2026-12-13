import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1,
});

// These should not actually work, but still not error out
MyTraceLight.logger.trace('test trace');
MyTraceLight.logger.debug('test debug');
MyTraceLight.logger.info('test info');
MyTraceLight.logger.warn('test warn');
MyTraceLight.logger.error('test error');
MyTraceLight.logger.fatal('test fatal');
const testVar = 'test';
MyTraceLight.logger.info(MyTraceLight.logger.fmt`formatted ${testVar}`);
