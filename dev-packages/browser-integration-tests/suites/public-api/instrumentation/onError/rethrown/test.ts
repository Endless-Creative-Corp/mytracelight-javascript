import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getMultipleMyTraceLightEnvelopeRequests, runScriptInSandbox } from '../../../../../utils/helpers';

mytracelightTest(
  'should NOT catch an exception already caught [but rethrown] via MyTraceLight.captureException',
  async ({ getLocalTestUrl, page, browserName }) => {
    if (browserName === 'webkit') {
      // This test fails on Webkit as errors thrown from `runScriptInSandbox` are Script Errors and skipped by MyTraceLight
      mytracelightTest.skip();
    }

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const errorEventsPromise = getMultipleMyTraceLightEnvelopeRequests<Event>(page, 2);

    await runScriptInSandbox(page, {
      content: `
      try {
        try {
          foo();
        } catch (e) {
          MyTraceLight.captureException(e);
          throw e; // intentionally re-throw
        }
      } catch (e) {
        // simulate an uncaught error without generating a Script error
        window.dispatchEvent(
          new ErrorEvent('error', { message: 'error', filename: 'file.js', lineno: 1, colno: 1, error: e }),
        );
      }

      MyTraceLight.captureException(new Error('error 2'));
    `,
    });

    const events = await errorEventsPromise;

    expect(events[0].exception?.values).toHaveLength(1);
    expect(events[0].exception?.values?.[0]).toMatchObject({
      type: 'ReferenceError',
      // this exact error message varies between browsers, but they should all reference 'foo'
      value: expect.stringContaining('foo'),
      mechanism: {
        type: 'generic',
        handled: true,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });

    // This is not a refernece error, but another generic error
    expect(events[1].exception?.values).toHaveLength(1);
    expect(events[1].exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'error 2',
      mechanism: {
        type: 'generic',
        handled: true,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
