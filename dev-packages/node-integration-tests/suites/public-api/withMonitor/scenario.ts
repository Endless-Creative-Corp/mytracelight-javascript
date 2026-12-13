import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.withMonitor(
  'cron-job-1',
  async () => {
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  },
  {
    schedule: { type: 'crontab', value: '* * * * *' },
  },
);

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.withMonitor(
  'cron-job-2',
  async () => {
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  },
  {
    schedule: { type: 'crontab', value: '* * * * *' },
    isolateTrace: true,
  },
);

setTimeout(() => {
  process.exit();
}, 500);
