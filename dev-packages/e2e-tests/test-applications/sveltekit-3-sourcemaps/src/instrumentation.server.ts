import * as MyTraceLight from '@mytracelight/sveltekit';

// SvelteKit 3 loads this file before the app, which is where `MyTraceLight.init` belongs.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});
