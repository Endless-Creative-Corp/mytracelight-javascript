import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest, runScriptInSandbox } from '../../../../../utils/helpers';

mytracelightTest(
  'should catch onerror calls with non-string first argument gracefully',
  async ({ getLocalTestUrl, page, browserName }) => {
    if (browserName === 'webkit') {
      // This test fails on Webkit as errors thrown from `runScriptInSandbox` are Script Errors and skipped by MyTraceLight
      mytracelightTest.skip();
    }

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const errorEventPromise = getFirstMyTraceLightEnvelopeRequest<Event>(page);

    await runScriptInSandbox(page, {
      content: `
        throw {
          type: 'Error',
          otherKey: 'otherValue',
        };
      `,
    });

    const eventData = await errorEventPromise;

    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'Object captured as exception with keys: otherKey, type',
      mechanism: {
        type: 'auto.browser.global_handlers.onerror',
        handled: false,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
