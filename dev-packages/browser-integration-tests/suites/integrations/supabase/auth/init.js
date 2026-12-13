import * as MyTraceLight from '@mytracelight/browser';
import { createClient } from '@supabase/supabase-js';

window.MyTraceLight = MyTraceLight;

const supabaseClient = createClient('https://test.supabase.co', 'test-key');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), MyTraceLight.supabaseIntegration({ supabaseClient })],
  tracesSampleRate: 1.0,
});

// Simulate authentication operations
async function performAuthenticationOperations() {
  await supabaseClient.auth.signInWithPassword({
    email: 'test@example.com',
    password: 'test-password',
  });

  await supabaseClient.auth.signOut();
}

performAuthenticationOperations();
