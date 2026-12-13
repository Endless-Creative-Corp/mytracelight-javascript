import * as MyTraceLight from '@mytracelight/node';
import { consola } from 'consola';

async function run() {
  consola.level = 5;
  const mytracelightReporter = MyTraceLight.createConsolaReporter();
  consola.addReporter(mytracelightReporter);

  // Object-first: args = [object, string] — first object becomes attributes, second arg is part of formatted message
  consola.info({ userId: 100, action: 'login' }, 'User logged in');

  // Object-first: args = [object] only — object keys become attributes, message is stringified object
  consola.info({ event: 'click', count: 2 });

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
void run();
