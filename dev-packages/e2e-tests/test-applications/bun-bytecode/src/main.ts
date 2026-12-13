/**
 * Verifies that @mytracelight/bun can be compiled with `bun build --compile --bytecode` without crashing at runtime.
 */
import * as MyTraceLight from '@mytracelight/bun';

MyTraceLight.init({
  dsn: 'https://username@domain/123',
  tracesSampleRate: 0,
});

console.log('Bun bytecode compilation: OK');
