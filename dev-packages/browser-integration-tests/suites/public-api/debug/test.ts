/* eslint-disable no-console */
import type { ConsoleMessage } from '@playwright/test';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';

mytracelightTest('logs debug messages correctly', async ({ getLocalTestUrl, page }) => {
  const bundleKey = process.env.PW_BUNDLE || '';
  const hasDebug = !bundleKey.includes('_min');

  const url = await getLocalTestUrl({ testDir: __dirname });

  const consoleMessages: string[] = [];

  page.on('console', (msg: ConsoleMessage) => {
    consoleMessages.push(msg.text());
  });

  await page.goto(url);

  if (hasDebug) {
    // The initial session capture is deferred to the browser's idle period, so its
    // "Discarded session" warning is emitted asynchronously. Wait for it before
    // logging so the console message order stays deterministic.
    await expect
      .poll(() => consoleMessages)
      .toContain('MyTraceLight Logger [warn]: Discarded session because of missing or non-string release');
  }

  await page.evaluate(() => console.log('test log'));

  expect(consoleMessages).toEqual(
    hasDebug
      ? [
          'MyTraceLight Logger [log]: Integration installed: EventFilters',
          'MyTraceLight Logger [log]: Integration installed: FunctionToString',
          'MyTraceLight Logger [log]: Integration installed: ConversationId',
          'MyTraceLight Logger [log]: Integration installed: BrowserApiErrors',
          'MyTraceLight Logger [log]: Integration installed: Breadcrumbs',
          'MyTraceLight Logger [log]: Integration installed: Console',
          'MyTraceLight Logger [log]: Global Handler attached: onerror',
          'MyTraceLight Logger [log]: Global Handler attached: onunhandledrejection',
          'MyTraceLight Logger [log]: Integration installed: GlobalHandlers',
          'MyTraceLight Logger [log]: Integration installed: LinkedErrors',
          'MyTraceLight Logger [log]: Integration installed: Dedupe',
          'MyTraceLight Logger [log]: Integration installed: HttpContext',
          'MyTraceLight Logger [log]: Integration installed: CultureContext',
          'MyTraceLight Logger [log]: Integration installed: BrowserSession',
          'MyTraceLight Logger [warn]: Discarded session because of missing or non-string release',
          'test log',
        ]
      : ['[MyTraceLight] Cannot initialize SDK with `debug` option using a non-debug bundle.', 'test log'],
  );
});
