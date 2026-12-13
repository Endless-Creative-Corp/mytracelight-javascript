import * as MyTraceLight from '@mytracelight/node';
import { consola } from 'consola';

async function run() {
  // Set consola level to capture all logs including debug and trace
  consola.level = 5;

  // Create a MyTraceLight reporter for consola
  const mytracelightReporter = MyTraceLight.createConsolaReporter();

  // Add the reporter to consola
  consola.addReporter(mytracelightReporter);

  // Test with scoped logger (tags)
  const taggedLogger = consola.withTag('api');
  taggedLogger.info('Tagged info message');
  taggedLogger.error('Tagged error message');

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
