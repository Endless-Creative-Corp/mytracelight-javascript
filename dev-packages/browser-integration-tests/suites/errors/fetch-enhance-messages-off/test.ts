import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest } from '../../../utils/helpers';

mytracelightTest(
  'enhanceFetchErrorMessages: false: enhances error for MyTraceLight while preserving original',
  async ({ getLocalTestUrl, page, browserName }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const reqPromise = waitForErrorRequest(page);
    const pageErrorPromise = new Promise<string>(resolve => {
      page.on('pageerror', error => {
        resolve(error.message);
      });
    });

    await page.goto(url);
    await page.evaluate('networkError()');

    const [req, pageErrorMessage] = await Promise.all([reqPromise, pageErrorPromise]);
    const eventData = envelopeRequestParser(req);
    const originalErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch',
      webkit: 'Load failed',
      firefox: 'NetworkError when attempting to fetch resource.',
    };

    const originalError = originalErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('mytracelight-test-external.io');

    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: originalError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);

mytracelightTest(
  'enhanceFetchErrorMessages: false: enhances subdomain errors',
  async ({ getLocalTestUrl, page, browserName }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const reqPromise = waitForErrorRequest(page);
    const pageErrorPromise = new Promise<string>(resolve => page.on('pageerror', error => resolve(error.message)));

    await page.goto(url);
    await page.evaluate('networkErrorSubdomain()');

    const [req, pageErrorMessage] = await Promise.all([reqPromise, pageErrorPromise]);
    const eventData = envelopeRequestParser(req);

    const originalErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch',
      webkit: 'Load failed',
      firefox: 'NetworkError when attempting to fetch resource.',
    };

    const originalError = originalErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('subdomain.mytracelight-test-external.io');
    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: originalError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);

mytracelightTest(
  'enhanceFetchErrorMessages: false: includes port in hostname',
  async ({ getLocalTestUrl, page, browserName }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const reqPromise = waitForErrorRequest(page);

    const pageErrorPromise = new Promise<string>(resolve => page.on('pageerror', error => resolve(error.message)));

    await page.goto(url);
    await page.evaluate('networkErrorWithPort()');

    const [req, pageErrorMessage] = await Promise.all([reqPromise, pageErrorPromise]);
    const eventData = envelopeRequestParser(req);

    const originalErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch',
      webkit: 'Load failed',
      firefox: 'NetworkError when attempting to fetch resource.',
    };

    const originalError = originalErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('mytracelight-test-external.io:3000');
    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: originalError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);
