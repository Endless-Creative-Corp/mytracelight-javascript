import { expect } from '@playwright/test';
import type { Event } from '@mytracelight/core';
import { mytracelightTest } from '../../../../utils/fixtures';
import type { EventAndTraceHeader } from '../../../../utils/helpers';
import {
  eventAndTraceHeaderRequestParser,
  getFirstMyTraceLightEnvelopeRequest,
  getMultipleMyTraceLightEnvelopeRequests,
  shouldSkipTracingTest,
} from '../../../../utils/helpers';

mytracelightTest.skip(shouldSkipTracingTest());

mytracelightTest(
  'should create a new trace for a navigation after the initial pageload',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [pageloadEvent, pageloadTraceHeaders] = await getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
      page,
      url,
      eventAndTraceHeaderRequestParser,
    );
    const [navigationEvent, navigationTraceHeaders] = await getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
      page,
      `${url}#foo`,
      eventAndTraceHeaderRequestParser,
    );

    const pageloadTraceContext = pageloadEvent.contexts?.trace;
    const navigationTraceContext = navigationEvent.contexts?.trace;

    expect(pageloadEvent.type).toEqual('transaction');
    expect(navigationEvent.type).toEqual('transaction');

    expect(pageloadTraceContext).toMatchObject({
      op: 'pageload',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

    expect(pageloadTraceHeaders).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: pageloadTraceContext?.trace_id,
      sample_rand: expect.any(String),
    });

    expect(navigationTraceContext).toMatchObject({
      op: 'navigation',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(navigationTraceContext).not.toHaveProperty('parent_span_id');

    expect(navigationTraceHeaders).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: navigationTraceContext?.trace_id,
      sample_rand: expect.any(String),
    });

    expect(pageloadTraceContext?.span_id).not.toEqual(navigationTraceContext?.span_id);
  },
);

mytracelightTest('error after pageload has pageload traceId', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const [pageloadEvent, pageloadTraceHeader] = await getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
    page,
    url,
    eventAndTraceHeaderRequestParser,
  );
  const pageloadTraceContext = pageloadEvent.contexts?.trace;

  expect(pageloadEvent.type).toEqual('transaction');
  expect(pageloadTraceContext).toMatchObject({
    op: 'pageload',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

  expect(pageloadTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: pageloadTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  const errorEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
    page,
    undefined,
    eventAndTraceHeaderRequestParser,
  );
  await page.locator('#errorBtn').click();
  const [errorEvent, errorTraceHeader] = await errorEventPromise;

  const errorTraceContext = errorEvent.contexts?.trace;
  expect(errorEvent.type).toEqual(undefined);

  expect(errorTraceContext).toEqual({
    trace_id: pageloadTraceContext?.trace_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });

  expect(errorTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: pageloadTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });
});

mytracelightTest('error during pageload has pageload traceId', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const envelopeRequestsPromise = getMultipleMyTraceLightEnvelopeRequests<EventAndTraceHeader>(
    page,
    2,
    undefined,
    eventAndTraceHeaderRequestParser,
  );
  await page.goto(url);
  await page.locator('#errorBtn').click();
  const envelopes = await envelopeRequestsPromise;

  const [pageloadEvent, pageloadTraceHeader] = envelopes.find(
    eventAndHeader => eventAndHeader[0].type === 'transaction',
  )!;
  const [errorEvent, errorTraceHeader] = envelopes.find(eventAndHeader => !eventAndHeader[0].type)!;

  const pageloadTraceContext = pageloadEvent?.contexts?.trace;

  expect(pageloadEvent.type).toEqual('transaction');
  expect(pageloadTraceContext).toMatchObject({
    op: 'pageload',
    trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });
  expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

  expect(pageloadTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: pageloadTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });

  const errorTraceContext = errorEvent?.contexts?.trace;

  expect(errorEvent.type).toEqual(undefined);
  expect(errorTraceContext).toEqual({
    trace_id: pageloadTraceContext?.trace_id,
    span_id: expect.stringMatching(/^[\da-f]{16}$/),
  });

  expect(errorTraceHeader).toEqual({
    environment: 'production',
    public_key: 'public',
    sample_rate: '1',
    sampled: 'true',
    trace_id: pageloadTraceContext?.trace_id,
    sample_rand: expect.any(String),
  });
});

mytracelightTest(
  'outgoing fetch request during pageload has pageload traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('http://mytracelight-test-site.example/**', route => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    const pageloadEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
      page,
      undefined,
      eventAndTraceHeaderRequestParser,
    );
    const requestPromise = page.waitForRequest('http://mytracelight-test-site.example/*');
    await page.goto(url);
    await page.locator('#fetchBtn').click();
    const [[pageloadEvent, pageloadTraceHeader], request] = await Promise.all([pageloadEventPromise, requestPromise]);

    const pageloadTraceContext = pageloadEvent.contexts?.trace;
    const pageloadTraceId = pageloadTraceContext?.trace_id;

    expect(pageloadEvent.type).toEqual('transaction');
    expect(pageloadTraceContext).toMatchObject({
      op: 'pageload',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

    expect(pageloadTraceHeader).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: pageloadTraceId,
      sample_rand: expect.any(String),
    });

    const headers = request.headers();

    // sampling decision is propagated from active span sampling decision
    expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${pageloadTraceId}-[0-9a-f]{16}-1$`));
    expect(headers['baggage']).toBe(
      `mytracelight-environment=production,mytracelight-public_key=public,mytracelight-trace_id=${pageloadTraceId},mytracelight-sampled=true,mytracelight-sample_rand=${pageloadTraceHeader?.sample_rand},mytracelight-sample_rate=1`,
    );
  },
);

mytracelightTest(
  'outgoing XHR request during pageload has pageload traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.route('http://mytracelight-test-site.example/**', route => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    const pageloadEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
      page,
      undefined,
      eventAndTraceHeaderRequestParser,
    );
    const requestPromise = page.waitForRequest('http://mytracelight-test-site.example/*');
    await page.goto(url);
    await page.locator('#xhrBtn').click();
    const [[pageloadEvent, pageloadTraceHeader], request] = await Promise.all([pageloadEventPromise, requestPromise]);

    const pageloadTraceContext = pageloadEvent.contexts?.trace;
    const pageloadTraceId = pageloadTraceContext?.trace_id;

    expect(pageloadEvent.type).toEqual('transaction');
    expect(pageloadTraceContext).toMatchObject({
      op: 'pageload',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

    expect(pageloadTraceHeader).toEqual({
      environment: 'production',
      public_key: 'public',
      sample_rate: '1',
      sampled: 'true',
      trace_id: pageloadTraceId,
      sample_rand: expect.any(String),
    });

    const headers = request.headers();

    // sampling decision is propagated from active span sampling decision
    expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${pageloadTraceId}-[0-9a-f]{16}-1$`));
    expect(headers['baggage']).toBe(
      `mytracelight-environment=production,mytracelight-public_key=public,mytracelight-trace_id=${pageloadTraceId},mytracelight-sampled=true,mytracelight-sample_rand=${pageloadTraceHeader?.sample_rand},mytracelight-sample_rate=1`,
    );
  },
);

// mytracelightTest(
//   'outgoing fetch request after pageload has pageload traceId in headers',
//   async ({ getLocalTestUrl, page }) => {
//     if (shouldSkipTracingTest()) {
//       mytracelightTest.skip();
//     }

//     const url = await getLocalTestUrl({ testDir: __dirname });

//     await page.route('http://mytracelight-test-site.example/**', route => {
//       return route.fulfill({
//         status: 200,
//         contentType: 'application/json',
//         body: JSON.stringify({}),
//       });
//     });

//     const pageloadEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
//       page,
//       undefined,
//       eventAndTraceHeaderRequestParser,
//     );
//     await page.goto(url);
//     const [pageloadEvent, pageloadTraceHeader] = await pageloadEventPromise;

//     const pageloadTraceContext = pageloadEvent.contexts?.trace;
//     const pageloadTraceId = pageloadTraceContext?.trace_id;

//     expect(pageloadEvent.type).toEqual('transaction');
//     expect(pageloadTraceContext).toMatchObject({
//       op: 'pageload',
//       trace_id: expect.stringMatching(/^[0-9a-f]{32}$/),
//       span_id: expect.stringMatching(/^[0-9a-f]{16}$/),
//     });
//     expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

//     expect(pageloadTraceHeader).toEqual({
//       environment: 'production',
//       public_key: 'public',
//       sample_rate: '1',
//       sampled: 'true',
//       trace_id: pageloadTraceId,
//     });

//     const requestPromise = page.waitForRequest('http://mytracelight-test-site.example/*');
//     await page.locator('#xhrBtn').click();
//     const request = await requestPromise;

//     const headers = request.headers();

//     // sampling decision is propagated from active span sampling decision
//     expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${pageloadTraceId}-[0-9a-f]{16}-1$`));
//     expect(headers['baggage']).toEqual(
//       `mytracelight-environment=production,mytracelight-public_key=public,mytracelight-trace_id=${pageloadTraceId},mytracelight-sample_rate=1,mytracelight-sampled=true`,
//     );
//   },
// )

// mytracelightTest(
//   'custom span and request headers after pageload have pageload traceId ',
//   async ({ getLocalTestUrl, page }) => {
//     if (shouldSkipTracingTest()) {
//       mytracelightTest.skip();
//     }

//     const url = await getLocalTestUrl({ testDir: __dirname });

//     await page.route('http://mytracelight-test-site.example/**', route => {
//       return route.fulfill({
//         status: 200,
//         contentType: 'application/json',
//         body: JSON.stringify({}),
//       });
//     });

//     const pageloadEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
//       page,
//       undefined,
//       eventAndTraceHeaderRequestParser,
//     );

//     await page.goto(url);

//     const [pageloadEvent, pageloadTraceHeader] = await pageloadEventPromise;

//     const pageloadTraceContext = pageloadEvent.contexts?.trace;
//     const pageloadTraceId = pageloadTraceContext?.trace_id;

//     expect(pageloadEvent.type).toEqual('transaction');
//     expect(pageloadTraceContext).toMatchObject({
//       op: 'pageload',
//       trace_id: expect.stringMatching(/^[0-9a-f]{32}$/),
//       span_id: expect.stringMatching(/^[0-9a-f]{16}$/),
//     });
//     expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

//     expect(pageloadTraceHeader).toEqual({
//       environment: 'production',
//       public_key: 'public',
//       sample_rate: '1',
//       sampled: 'true',
//       trace_id: pageloadTraceId,
//     });

//     const requestPromise = page.waitForRequest('http://mytracelight-test-site.example/**');
//     const customTransactionEventPromise = getFirstMyTraceLightEnvelopeRequest<EventAndTraceHeader>(
//       page,
//       undefined,
//       eventAndTraceHeaderRequestParser,
//     );

//     await page.locator('#spanAndFetchBtn').click();

//     const [[customTransactionEvent, customTransactionTraceHeader], request] = await Promise.all([
//       customTransactionEventPromise,
//       requestPromise,
//     ]);

//     const customTransactionTraceContext = customTransactionEvent.contexts?.trace;

//     expect(customTransactionEvent.type).toEqual('transaction');
//     expect(customTransactionTraceContext).toMatchObject({
//       trace_id: pageloadTraceId,
//     });

//     expect(customTransactionTraceHeader).toEqual({
//       environment: 'production',
//       public_key: 'public',
//       sample_rate: '1',
//       sampled: 'true',
//       trace_id: pageloadTraceId,
//     });

//     const headers = request.headers();

//     // sampling decision is propagated from active span sampling decision
//     expect(headers['mytracelight-trace']).toMatch(new RegExp(`^${pageloadTraceId}-[0-9a-f]{16}-1$`));
//     expect(headers['baggage']).toEqual(
//       `mytracelight-environment=production,mytracelight-public_key=public,mytracelight-trace_id=${pageloadTraceId},mytracelight-sample_rate=1,mytracelight-sampled=true`,
//     );
//   },
// );

mytracelightTest(
  'user feedback event after pageload has pageload traceId in headers',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname, handleLazyLoadedFeedback: true });

    const pageloadEvent = await getFirstMyTraceLightEnvelopeRequest<Event>(page, url);
    const pageloadTraceContext = pageloadEvent.contexts?.trace;

    expect(pageloadTraceContext).toMatchObject({
      op: 'pageload',
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
    expect(pageloadTraceContext).not.toHaveProperty('parent_span_id');

    const feedbackEventsPromise = getMultipleMyTraceLightEnvelopeRequests<Event>(page, 1, { envelopeType: 'feedback' });

    await page.getByText('Report a Bug').click();
    expect(await page.locator(':visible:text-is("Report a Bug")').count()).toEqual(1);
    await page.locator('[name="name"]').fill('Jane Doe');
    await page.locator('[name="email"]').fill('janedoe@example.org');
    await page.locator('[name="message"]').fill('my example feedback');
    await page.locator('[data-mytracelight-feedback] .btn--primary').click();

    const [feedbackEvent] = await feedbackEventsPromise;

    expect(feedbackEvent.type).toEqual('feedback');

    const feedbackTraceContext = feedbackEvent.contexts?.trace;

    expect(feedbackTraceContext).toMatchObject({
      trace_id: pageloadTraceContext?.trace_id,
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
    });
  },
);
