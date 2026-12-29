import { afterAll, describe, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';

describe('ContextLines integration in CJS', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('does not leak open file handles', async () => {
    await createRunner(__dirname, 'scenario.ts')
      .expectN(10, {
        event: {},
      })
      .start()
      .completed();
  });
});
