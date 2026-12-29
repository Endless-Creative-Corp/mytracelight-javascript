import { expect, test } from '@playwright/test';
import { collectStreamedSpansUntilSegment, getSpanOp } from '@mytracelight-internal/test-utils';

test('sends a pageload span with component tracking init spans', async ({ page }) => {
  const spansPromise = collectStreamedSpansUntilSegment('svelte-5', span => getSpanOp(span) === 'pageload');

  await page.goto(`/`);

  const spans = await spansPromise;
  const pageloadSpan = spans.find(span => getSpanOp(span) === 'pageload' && span.is_segment);

  expect(pageloadSpan?.name).toBe('Pageload');
  expect(pageloadSpan?.attributes).toMatchObject({
    'mytracelight.op': { value: 'pageload', type: 'string' },
    'mytracelight.origin': { value: 'auto.pageload.browser', type: 'string' },
    'mytracelight.segment.name.source': { value: 'url', type: 'string' },
    'url.path': { value: '/', type: 'string' },
  });

  expect(spans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'App',
        attributes: expect.objectContaining({
          'mytracelight.op': { value: 'ui.mount', type: 'string' },
          'mytracelight.origin': { value: 'auto.ui.svelte', type: 'string' },
          'ui.component_name': { value: 'App', type: 'string' },
          'mytracelight.description': { value: '<App>', type: 'string' },
        }),
      }),
      expect.objectContaining({
        name: 'Counter',
        attributes: expect.objectContaining({
          'mytracelight.op': { value: 'ui.mount', type: 'string' },
          'mytracelight.origin': { value: 'auto.ui.svelte', type: 'string' },
          'ui.component_name': { value: 'Counter', type: 'string' },
          'mytracelight.description': { value: '<Counter>', type: 'string' },
        }),
      }),
    ]),
  );
});
