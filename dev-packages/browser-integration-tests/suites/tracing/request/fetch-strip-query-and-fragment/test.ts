import { HTTP_CLIENT } from '@mytracelight/conventions/op';
import {
  HTTP_REQUEST_METHOD,
  URL_FULL,
  URL_QUERY,
  HTTP_RESPONSE_STATUS_CODE,
  HTTP_RESPONSE_BODY_SIZE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
  SERVER_ADDRESS,
  URL_FRAGMENT,
} from '@mytracelight/conventions/attributes';
import { expect } from '@playwright/test';
import { mytracelightTest } from '../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../utils/helpers';
import { getSpanOp, waitForStreamedSpan } from '../../../../utils/spanUtils';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest('strips query params in fetch request spans', async ({ getLocalTestUrl, page }) => {
  await page.route('http://mytracelight-test-site.example/*', route => route.fulfill({ body: 'ok' }));

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  const rootPromise = waitForStreamedSpan(page, span => span.is_segment && span.name === 'rootSpan');
  const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
  await page.locator('#btnQuery').click();
  const [rootSpan, requestSpan] = await Promise.all([rootPromise, requestPromise]);

  expect(rootSpan.name).toBe('rootSpan');

  expect(requestSpan).toMatchObject({
    name: 'GET mytracelight-test-site.example',
    parent_span_id: rootSpan.span_id,
    span_id: expect.stringMatching(/[a-f\d]{16}/),
    start_timestamp: expect.any(Number),
    end_timestamp: expect.any(Number),
    trace_id: rootSpan.trace_id,
    attributes: expect.objectContaining({
      [HTTP_REQUEST_METHOD]: { type: 'string', value: 'GET' },
      [URL_FULL]: { type: 'string', value: 'http://mytracelight-test-site.example/0?id=123;page=5' },
      [URL_QUERY]: { type: 'string', value: 'id=123;page=5' },
      [HTTP_RESPONSE_STATUS_CODE]: { type: 'integer', value: 200 },
      [HTTP_RESPONSE_BODY_SIZE]: { type: 'integer', value: 2 },
      [MYTRACELIGHT_OP]: { type: 'string', value: HTTP_CLIENT },
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.http.browser' },
      type: { type: 'string', value: 'fetch' },
      [SERVER_ADDRESS]: { type: 'string', value: 'mytracelight-test-site.example' },
    }),
  });

  expect(requestSpan?.attributes).not.toHaveProperty([URL_FRAGMENT]);
});

mytracelightTest('strips hash fragment in fetch request spans', async ({ getLocalTestUrl, page }) => {
  await page.route('http://mytracelight-test-site.example/*', route => route.fulfill({ body: 'ok' }));

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  const rootPromise = waitForStreamedSpan(page, span => span.is_segment && span.name === 'rootSpan');
  const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
  await page.locator('#btnFragment').click();
  const [rootSpan, requestSpan] = await Promise.all([rootPromise, requestPromise]);

  expect(rootSpan.name).toBe('rootSpan');

  expect(requestSpan).toMatchObject({
    name: 'GET mytracelight-test-site.example',
    parent_span_id: rootSpan.span_id,
    span_id: expect.stringMatching(/[a-f\d]{16}/),
    start_timestamp: expect.any(Number),
    end_timestamp: expect.any(Number),
    trace_id: rootSpan.trace_id,
    attributes: expect.objectContaining({
      [HTTP_REQUEST_METHOD]: { type: 'string', value: 'GET' },
      [URL_FULL]: { type: 'string', value: 'http://mytracelight-test-site.example/1#fragment' },
      [URL_FRAGMENT]: { type: 'string', value: 'fragment' },
      [HTTP_RESPONSE_STATUS_CODE]: { type: 'integer', value: 200 },
      [HTTP_RESPONSE_BODY_SIZE]: { type: 'integer', value: 2 },
      [MYTRACELIGHT_OP]: { type: 'string', value: HTTP_CLIENT },
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.http.browser' },
      type: { type: 'string', value: 'fetch' },
      [SERVER_ADDRESS]: { type: 'string', value: 'mytracelight-test-site.example' },
    }),
  });

  expect(requestSpan?.attributes).not.toHaveProperty([URL_QUERY]);
});

mytracelightTest('strips hash fragment and query params in fetch request spans', async ({ getLocalTestUrl, page }) => {
  await page.route('http://mytracelight-test-site.example/*', route => route.fulfill({ body: 'ok' }));

  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.goto(url);

  const rootPromise = waitForStreamedSpan(page, span => span.is_segment && span.name === 'rootSpan');
  const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
  await page.locator('#btnQueryFragment').click();
  const [rootSpan, requestSpan] = await Promise.all([rootPromise, requestPromise]);

  expect(rootSpan.name).toBe('rootSpan');

  expect(requestSpan).toMatchObject({
    name: 'GET mytracelight-test-site.example',
    parent_span_id: rootSpan.span_id,
    span_id: expect.stringMatching(/[a-f\d]{16}/),
    start_timestamp: expect.any(Number),
    end_timestamp: expect.any(Number),
    trace_id: rootSpan.trace_id,
    attributes: expect.objectContaining({
      [HTTP_REQUEST_METHOD]: { type: 'string', value: 'GET' },
      [URL_FULL]: { type: 'string', value: 'http://mytracelight-test-site.example/2?id=1#fragment' },
      [URL_QUERY]: { type: 'string', value: 'id=1' },
      [URL_FRAGMENT]: { type: 'string', value: 'fragment' },
      [HTTP_RESPONSE_STATUS_CODE]: { type: 'integer', value: 200 },
      [HTTP_RESPONSE_BODY_SIZE]: { type: 'integer', value: 2 },
      [MYTRACELIGHT_OP]: { type: 'string', value: HTTP_CLIENT },
      [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.http.browser' },
      type: { type: 'string', value: 'fetch' },
      [SERVER_ADDRESS]: { type: 'string', value: 'mytracelight-test-site.example' },
    }),
  });
});

mytracelightTest(
  'strips hash fragment and query params in same-origin fetch request spans',
  async ({ getLocalTestUrl, page }) => {
    await page.route('**/*', route => route.fulfill({ body: 'ok' }));

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const rootPromise = waitForStreamedSpan(page, span => span.is_segment && span.name === 'rootSpan');
    const requestPromise = waitForStreamedSpan(page, span => getSpanOp(span) === HTTP_CLIENT);
    await page.locator('#btnQueryFragmentSameOrigin').click();
    const [rootSpan, requestSpan] = await Promise.all([rootPromise, requestPromise]);

    expect(rootSpan.name).toBe('rootSpan');

    expect(requestSpan).toMatchObject({
      name: 'GET mytracelight-test.io',
      parent_span_id: rootSpan.span_id,
      span_id: expect.stringMatching(/[a-f\d]{16}/),
      start_timestamp: expect.any(Number),
      end_timestamp: expect.any(Number),
      trace_id: rootSpan.trace_id,
      attributes: expect.objectContaining({
        [HTTP_REQUEST_METHOD]: { type: 'string', value: 'GET' },
        [URL_FULL]: { type: 'string', value: 'http://mytracelight-test.io/api/users?id=1#fragment' },
        [URL_QUERY]: { type: 'string', value: 'id=1' },
        [URL_FRAGMENT]: { type: 'string', value: 'fragment' },
        [HTTP_RESPONSE_STATUS_CODE]: { type: 'integer', value: 200 },
        [HTTP_RESPONSE_BODY_SIZE]: { type: 'integer', value: 2 },
        [MYTRACELIGHT_OP]: { type: 'string', value: HTTP_CLIENT },
        [MYTRACELIGHT_ORIGIN]: { type: 'string', value: 'auto.http.browser' },
        type: { type: 'string', value: 'fetch' },
        [SERVER_ADDRESS]: { type: 'string', value: 'mytracelight-test.io' },
      }),
    });
  },
);
