import { expect, test } from '@playwright/test';
import { getSpanOp, waitForStreamedSpan } from '@mytracelight-internal/test-utils';
import { HTTP_SERVER, PAGELOAD } from '@mytracelight/conventions/op';

test.skip(!process.env.E2E_RELEASE_NOT_INJECTED, 'Only for builds with `release.inject: false`');

test('sends server and pageload spans with the release', async ({ page }) => {
  const serverSpanPromise = waitForStreamedSpan('nextjs-16', span => {
    return span.name === 'GET /pageload-tracing' && getSpanOp(span) === HTTP_SERVER && span.is_segment;
  });
  const pageloadSpanPromise = waitForStreamedSpan('nextjs-16', span => {
    return span.name === '/pageload-tracing' && getSpanOp(span) === PAGELOAD && span.is_segment;
  });

  await page.goto('/pageload-tracing');

  const [serverSpan, pageloadSpan] = await Promise.all([serverSpanPromise, pageloadSpanPromise]);
  expect(serverSpan.attributes['mytracelight.release']?.value).toBe('foobar123');
  expect(pageloadSpan.attributes['mytracelight.release']?.value).toBe('foobar123');
});

test('keeps the release out of the client bundles', async ({ page }) => {
  const scriptBodies: Promise<string>[] = [];
  page.on('response', response => {
    if (response.url().includes('/_next/static/') && response.url().endsWith('.js')) {
      scriptBodies.push(response.text());
    }
  });

  const documentResponse = await page.goto('/pageload-tracing');
  await page.waitForLoadState('networkidle');

  expect(await documentResponse?.headerValue('server-timing')).toContain('mytracelight-release;desc="foobar123"');
  expect(scriptBodies.length).toBeGreaterThan(0);
  expect((await Promise.all(scriptBodies)).filter(body => body.includes('foobar123'))).toEqual([]);
});
