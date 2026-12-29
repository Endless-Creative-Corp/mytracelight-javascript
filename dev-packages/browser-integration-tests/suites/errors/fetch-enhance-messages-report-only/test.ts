import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest } from '../../../utils/helpers';

mytracelightTest(
  'enhanceFetchErrorMessages: report-only: enhances error for MyTraceLight while preserving original',
  async ({ getLocalTestUrl, page, browserName }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const reqPromise = waitForErrorRequest(page);
    const pageErrorPromise = new Promise<string>(resolve => page.on('pageerror', error => resolve(error.message)));

    await page.goto(url);
    await page.evaluate('networkError()');

    const [req, pageErrorMessage] = await Promise.all([reqPromise, pageErrorPromise]);
    const eventData = envelopeRequestParser(req);
    const originalErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch',
      webkit: 'Load failed',
      firefox: 'NetworkError when attempting to fetch resource.',
    };

    const enhancedErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch (mytracelight-test-external.io)',
      webkit: 'Load failed (mytracelight-test-external.io)',
      firefox: 'NetworkError when attempting to fetch resource. (mytracelight-test-external.io)',
    };

    const originalError = originalErrorMap[browserName];
    const enhancedError = enhancedErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('mytracelight-test-external.io');

    // Verify MyTraceLight received the enhanced message
    // Note: In report-only mode, the original error message remains unchanged
    // at the JavaScript level (for third-party package compatibility),
    // but MyTraceLight gets the enhanced version via __mytracelight_fetch_url_host__
    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: enhancedError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);

mytracelightTest(
  'enhanceFetchErrorMessages: report-only: enhances subdomain errors',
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

    const enhancedErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch (subdomain.mytracelight-test-external.io)',
      webkit: 'Load failed (subdomain.mytracelight-test-external.io)',
      firefox: 'NetworkError when attempting to fetch resource. (subdomain.mytracelight-test-external.io)',
    };

    const originalError = originalErrorMap[browserName];
    const enhancedError = enhancedErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('subdomain.mytracelight-test-external.io');
    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: enhancedError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);

mytracelightTest(
  'enhanceFetchErrorMessages: report-only: includes port in hostname',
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

    const enhancedErrorMap: Record<string, string> = {
      chromium: 'Failed to fetch (mytracelight-test-external.io:3000)',
      webkit: 'Load failed (mytracelight-test-external.io:3000)',
      firefox: 'NetworkError when attempting to fetch resource. (mytracelight-test-external.io:3000)',
    };

    const originalError = originalErrorMap[browserName];
    const enhancedError = enhancedErrorMap[browserName];

    expect(pageErrorMessage).toContain(originalError);
    expect(pageErrorMessage).not.toContain('mytracelight-test-external.io:3000');
    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'TypeError',
      value: enhancedError,
      mechanism: {
        handled: false,
        type: 'auto.browser.global_handlers.onunhandledrejection',
      },
    });
  },
);
