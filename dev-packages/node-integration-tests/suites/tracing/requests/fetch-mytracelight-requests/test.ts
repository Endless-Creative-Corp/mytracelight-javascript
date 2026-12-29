import { MYTRACELIGHT_OP, URL_FULL } from '@mytracelight/conventions/attributes';
import { HTTP_CLIENT } from '@mytracelight/conventions/op';
import { createTestServer } from '@mytracelight-internal/test-utils';
import { describe, expect } from 'vitest';
import { createEsmAndCjsTests } from '../../../../utils/runner';

describe('outgoing fetch requests to MyTraceLight', () => {
  createEsmAndCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    test('does not create spans for requests to MyTraceLight', async () => {
      const [SERVER_URL, closeTestServer] = await createTestServer().start();

      await createRunner()
        .withEnv({ SERVER_URL })
        .expect({
          span: container => {
            const requestSpans = container.items.filter(
              span => span.attributes[MYTRACELIGHT_OP]?.value === HTTP_CLIENT,
            );
            expect(requestSpans.map(span => span.attributes[URL_FULL]?.value)).toEqual([`${SERVER_URL}/api/v0`]);
          },
        })
        .start()
        .completed();
      closeTestServer();
    });
  });
});
