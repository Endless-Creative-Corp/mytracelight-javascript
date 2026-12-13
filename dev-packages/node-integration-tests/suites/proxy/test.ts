import { afterAll, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../utils/runner';

afterAll(() => {
  cleanupChildProcesses();
});

test('proxies mytracelight requests', async () => {
  await createRunner(__dirname, 'basic.js')
    .withMockMyTraceLightServer()
    .expect({
      event: {
        message: 'Hello, via proxy!',
      },
    })
    .start()
    .completed();
});
