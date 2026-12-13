import * as MyTraceLight from '@mytracelight/node';
import { consola } from 'consola';

async function run() {
  // Set consola level to capture all logs including debug and trace
  consola.level = 5;

  // Create a MyTraceLight reporter for consola
  const mytracelightReporter = MyTraceLight.createConsolaReporter();

  // Add the reporter to consola
  consola.addReporter(mytracelightReporter);

  // Test basic logging with different types
  consola.info('Test info message');
  consola.error('Test error message');
  consola.warn('Test warn message');

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
