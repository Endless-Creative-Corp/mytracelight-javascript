import { expect, test } from '@playwright/test';
import { MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import { HTTP_SERVER, PAGELOAD } from '@mytracelight/conventions/op';
import { getSpanOp, waitForStreamedSpan } from '@mytracelight-internal/test-utils';

test('continues the server trace in the pageload of a Pages Router page', async ({ page }) => {
  const serverSpanPromise = waitForStreamedSpan('nextjs-16-standalone', span => {
    return span.name === 'GET /pages-router-ssr' && getSpanOp(span) === HTTP_SERVER && span.is_segment;
  });

  const pageloadSpanPromise = waitForStreamedSpan('nextjs-16-standalone', span => {
    return span.name === '/pages-router-ssr' && getSpanOp(span) === PAGELOAD && span.is_segment;
  });

  await page.goto('/pages-router-ssr');

  const serverSpan = await serverSpanPromise;
  const pageloadSpan = await pageloadSpanPromise;

  expect(serverSpan.trace_id).toBeDefined();
  expect(pageloadSpan.trace_id).toBe(serverSpan.trace_id);
  expect(pageloadSpan.attributes[MYTRACELIGHT_ORIGIN]?.value).toBe('auto.pageload.nextjs.pages_router_instrumentation');
});

const INJECTED_TRACE_ID = '12345678901234567890123456789012';
const INJECTED_PARENT_SPAN_ID = '1234567890123456';

test('continues the trace of injected meta tags instead of the server trace in a Pages Router page', async ({
  page,
}) => {
  // Stands in for a mobile SDK that injects the tags into the document of a WebView. They go after the tags Next.js
  // renders for the request, so the order of the tags cannot decide the outcome. Rewriting the response instead is
  // not an option: Chrome denies a document fulfilled by Playwright the requests to the event proxy on localhost.
  await page.addInitScript(
    ({ mytracelightTrace, baggage }) => {
      const observer = new MutationObserver(() => {
        const head = document.head;
        if (!head?.querySelector('meta[name="mytracelight-trace"]') || !head.querySelector('meta[name="baggage"]')) {
          return;
        }
        observer.disconnect();
        for (const [name, content] of [
          ['mytracelight-trace', mytracelightTrace],
          ['baggage', baggage],
        ] as const) {
          const meta = document.createElement('meta');
          meta.name = name;
          meta.content = content;
          head.appendChild(meta);
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    },
    {
      mytracelightTrace: `${INJECTED_TRACE_ID}-${INJECTED_PARENT_SPAN_ID}-1`,
      baggage: `mytracelight-trace_id=${INJECTED_TRACE_ID},mytracelight-sampled=true,mytracelight-sample_rate=1,mytracelight-environment=qa`,
    },
  );

  const pageloadSpanPromise = waitForStreamedSpan('nextjs-16-standalone', span => {
    return span.name === '/pages-router-ssr' && getSpanOp(span) === PAGELOAD && span.is_segment;
  });

  await page.goto('/pages-router-ssr');

  const pageloadSpan = await pageloadSpanPromise;

  const mytracelightTraceTags = await page
    .locator('meta[name="mytracelight-trace"]')
    .evaluateAll(tags => tags.map(tag => tag.getAttribute('content')));

  // The browser SDK falls back to the first `mytracelight-trace` tag. With the injected tag last, that fallback cannot be
  // what makes this test pass.
  expect(mytracelightTraceTags).toHaveLength(2);
  expect(mytracelightTraceTags[0]).not.toContain(INJECTED_TRACE_ID);
  expect(mytracelightTraceTags[1]).toContain(INJECTED_TRACE_ID);
  expect(pageloadSpan.trace_id).toBe(INJECTED_TRACE_ID);
  expect(pageloadSpan.parent_span_id).toBe(INJECTED_PARENT_SPAN_ID);
});
