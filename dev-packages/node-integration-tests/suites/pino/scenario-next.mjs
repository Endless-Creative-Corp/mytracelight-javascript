import * as MyTraceLight from '@mytracelight/node';
import pino from 'pino-next';

const logger = pino({ name: 'myapp' });

MyTraceLight.withIsolationScope(() => {
  MyTraceLight.startSpan({ name: 'startup' }, () => {
    logger.info({ user: 'user-id', something: { more: 3, complex: 'nope' } }, 'hello world');
  });
});

setTimeout(() => {
  MyTraceLight.withIsolationScope(() => {
    MyTraceLight.startSpan({ name: 'later' }, () => {
      logger.error(new Error('oh no'));
    });
  });
}, 1000);
