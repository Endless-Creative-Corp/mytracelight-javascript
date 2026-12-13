import * as MyTraceLight from '@mytracelight/sveltekit';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});

export const handleError = MyTraceLight.handleErrorWithMyTraceLight();
