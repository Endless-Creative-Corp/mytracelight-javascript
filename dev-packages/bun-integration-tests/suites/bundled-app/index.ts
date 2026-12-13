import * as MyTraceLight from '@mytracelight/bun';

MyTraceLight.init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

// eslint-disable-next-line no-console
console.log('MyTraceLight initialized');
