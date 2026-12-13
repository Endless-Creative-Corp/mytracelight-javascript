import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/browser';
import { mytracelightTest } from '../../../../../utils/fixtures';
import { getFirstMyTraceLightEnvelopeRequest } from '../../../../../utils/helpers';

// see: https://github.com/getsentry/sentry-javascript/issues/768
mytracelightTest(
  'should record breadcrumb if accessing the target property of an event throws an exception',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const promise = getFirstMyTraceLightEnvelopeRequest<Event>(page);

    await page.locator('#input1').pressSequentially('test', { delay: 1 });

    await page.evaluate('MyTraceLight.captureException("test exception")');

    const eventData = await promise;

    expect(eventData.breadcrumbs).toHaveLength(1);
    expect(eventData.breadcrumbs).toEqual([
      {
        category: 'ui.input',
        message: 'body > input#input1[type="text"]',
        timestamp: expect.any(Number),
      },
    ]);
  },
);
