import { MYTRACELIGHT_SEGMENT_NAME_SOURCE, MYTRACELIGHT_OP } from '@mytracelight/conventions/attributes';
import type { Span } from '@mytracelight/core';
import { spanToStaticSpanJSON } from '@mytracelight/core';
import type { MutableRootSpan } from '../../server/enhanceHandleRequestRootSpan';

/**
 * Adapts a live `Span` to the `MutableRootSpan` shape the root-span enhancers operate on.
 *
 * The enhancers run in a `spanEnd` hook (before the span is serialized/frozen), so their writes flow
 * into both the legacy transaction event and the streamed span JSON without a separate code path.
 *
 * `setName` is deliberately not `span.updateName()`: `updateName` stamps `mytracelight.source: 'custom'` as a
 * side effect, which would clobber the source the enhancers set (or a `route`/`url` source hoisted at
 * span start). We preserve the current source across the rename so only explicit source writes take effect.
 */
export function createLiveRootSpanAdapter(span: Span): MutableRootSpan {
  const attributes = spanToStaticSpanJSON(span).data;
  return {
    attributes,
    getName: () => spanToStaticSpanJSON(span).description,
    setName: (name: string) => {
      const source = attributes[MYTRACELIGHT_SEGMENT_NAME_SOURCE];
      span.updateName(name);
      span.setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, source);
    },
    setOp: (op: string) => {
      span.setAttribute(MYTRACELIGHT_OP, op);
    },
  };
}
