import * as MyTraceLight from '@mytracelight/browser';
import { createClient } from '@supabase/supabase-js';

window.MyTraceLight = MyTraceLight;

const supabaseClient = createClient('https://test.supabase.co', 'test-key');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), MyTraceLight.supabaseIntegration({ supabaseClient })],
  tracesSampleRate: 1.0,
});

// Simulate database operations
async function performDatabaseOperations() {
  try {
    await supabaseClient.from('todos').insert([{ title: 'Test Todo' }]);

    await supabaseClient.from('todos').select('*');

    // Trigger an error to capture the breadcrumbs
    throw new Error('Test Error');
  } catch (error) {
    MyTraceLight.captureException(error);
  }
}

performDatabaseOperations();
