import * as MyTraceLight from '@mytracelight/node';
fetch('http://localhost:9999/external').catch(async () => {
  await MyTraceLight.flush();
});
