import * as MyTraceLight from '@mytracelight/node';
import pino from 'pino';

const logger = pino({ name: 'myapp' });

function firstProblem() {
  logger.error({ requestId: 'def-456' }, 'Something went wrong');
}

function secondProblem() {
  logger.error({ requestId: 'ghi-789' }, 'Something else went wrong');
}

MyTraceLight.withIsolationScope(() => {
  logger.error(
    { err: new Error('failed to fetch user'), requestId: 'abc-123', message: 'upstream said Not Found' },
    'Failed to do X',
  );
});

setTimeout(() => {
  MyTraceLight.withIsolationScope(() => {
    firstProblem();
    secondProblem();
  });
}, 500);
