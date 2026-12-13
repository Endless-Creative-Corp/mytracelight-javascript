import * as MyTraceLight from '@mytracelight/node';
import { consola } from 'consola';

async function run() {
  // Test custom levels filtering
  const customReporter = MyTraceLight.createConsolaReporter({
    levels: ['error', 'warn'], // Only capture errors and warnings
  });

  // Add the custom reporter to consola
  consola.addReporter(customReporter);

  consola.info('This should not be captured');
  consola.warn('This should be captured');
  consola.error('This should also be captured');

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
