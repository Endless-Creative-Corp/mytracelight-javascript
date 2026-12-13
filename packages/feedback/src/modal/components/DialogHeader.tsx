import type { FeedbackInternalOptions } from '@mytracelight/core';
import type { VNode } from 'preact';
import { h } from 'preact'; // eslint-disable-line @typescript-eslint/no-unused-vars
import { MyTraceLightLogo } from './MyTraceLightLogo';

export interface Props {
  options: FeedbackInternalOptions;
}

export function DialogHeader({ options }: Props): VNode {
  return (
    <h2 class="dialog__header">
      <span class="dialog__title">{options.formTitle}</span>
      {options.showBranding ? (
        <a
          class="brand-link"
          target="_blank"
          href="https://mytracelight.my.id/welcome/"
          title="Powered by MyTraceLight"
          rel="noopener noreferrer"
        >
          <MyTraceLightLogo />
        </a>
      ) : null}
    </h2>
  );
}
