import type { VNode } from 'preact';
import { h } from 'preact';

/**
 * MyTraceLight wordmark (plain text)
 */
export function MyTraceLightLogo(): VNode {
  return (
    <svg width="96" height="30" viewBox="0 0 96 30" fill="inherit">
      <text x="0" y="20" font-size="13" font-weight="bold" font-family="sans-serif">
        MyTraceLight
      </text>
    </svg>
  );
}
