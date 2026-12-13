import { DurableObject, WorkerEntrypoint, WorkflowEntrypoint } from 'cloudflare:workers';
import { describe, it } from 'vitest';
import type { CloudflareOptions } from '../src/client';
import { defineCloudflareOptions } from '../src/defineCloudflareOptions';
import { instrumentAgentWithMyTraceLight, instrumentDurableObjectWithMyTraceLight } from '../src/durableobject';
import { instrumentWorkerEntrypoint } from '../src/instrumentations/instrumentWorkerEntrypoint';
import { mytracelightPagesPlugin } from '../src/pages-plugin';
import { withMyTraceLight } from '../src/withMyTraceLight';
import { instrumentWorkflowWithMyTraceLight } from '../src/workflows';

interface TestEnv {
  MYTRACELIGHT_DSN: string;
}

const dsn = 'https://public@dsn.ingest.mytracelight.my.id/1337';

const handler = {
  fetch(): Response {
    return new Response('ok');
  },
} satisfies ExportedHandler<TestEnv>;

class TestDurableObject extends DurableObject<TestEnv> {}

class TestWorkerEntrypoint extends WorkerEntrypoint<TestEnv> {
  public ping(): string {
    return 'pong';
  }
}

class TestWorkflow extends WorkflowEntrypoint<TestEnv> {
  public async run(): Promise<void> {}
}

declare const flag: boolean;
declare const preTypedOptions: CloudflareOptions;
declare const makeOptions: () => CloudflareOptions;

// The options callback returns a *fresh* object literal across a function boundary, where
// TypeScript's excess property check does not reach. `StrictCloudflareOptions` restores it —
// without these assertions a typo like `tracesSampleRte` silently compiles.
//
// Keep each asserted call on a single line: the formatter wraps longer calls and would move
// the `@ts-expect-error` directive away from the line the error is reported on.
describe('options are checked for unknown keys', () => {
  it('rejects an unknown key alongside valid ones', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    withMyTraceLight(env => ({ dsn: env.MYTRACELIGHT_DSN, wrongKey: 123 }), handler);
  });

  it('rejects an options object where every key is unknown', () => {
    // @ts-expect-error - `tracesSampleRte` is a typo for `tracesSampleRate`
    withMyTraceLight(() => ({ tracesSampleRte: 1 }), handler);
  });

  it('rejects a wrong value type on a known key', () => {
    // @ts-expect-error - `tracesSampleRate` is a number
    withMyTraceLight(() => ({ dsn, tracesSampleRate: 'high' }), handler);
  });

  it('rejects a callback returning a function instead of options', () => {
    // @ts-expect-error - the options factory was returned instead of called
    withMyTraceLight(() => makeOptions, handler);
  });

  it('rejects unknown keys in instrumentDurableObjectWithMyTraceLight', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentDurableObjectWithMyTraceLight(() => ({ dsn, wrongKey: 1 }), TestDurableObject);
  });

  it('rejects unknown keys in instrumentAgentWithMyTraceLight', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentAgentWithMyTraceLight(() => ({ dsn, wrongKey: 1 }), TestDurableObject);
  });

  it('rejects unknown keys in instrumentWorkerEntrypoint', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentWorkerEntrypoint(() => ({ dsn, wrongKey: 1 }), TestWorkerEntrypoint);
  });

  it('rejects unknown keys in instrumentWorkflowWithMyTraceLight', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    instrumentWorkflowWithMyTraceLight(() => ({ dsn, wrongKey: 1 }), TestWorkflow);
  });

  it('rejects unknown keys in defineCloudflareOptions', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    defineCloudflareOptions(() => ({ dsn, wrongKey: 1 }));
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    defineCloudflareOptions({ dsn, wrongKey: 1 });
  });

  it('rejects unknown keys in mytracelightPagesPlugin', () => {
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    mytracelightPagesPlugin(() => ({ dsn, wrongKey: 1 }));
    // @ts-expect-error - `wrongKey` is not a CloudflareOptions key
    mytracelightPagesPlugin({ dsn, wrongKey: 1 });
  });
});

describe('valid options keep compiling', () => {
  it('accepts known keys, including Cloudflare-specific ones', () => {
    withMyTraceLight(
      env => ({
        dsn: env.MYTRACELIGHT_DSN,
        tracesSampleRate: 1,
        serverName: 'my-worker',
        rpcTracePropagationBindings: ['ORDERS', /^SVC_/],
        durableObjectSqlSpanAllowlist: ['cf_my_table', /^cf_reports_/],
        isStreamingResponse: (response, request) =>
          request.url.endsWith('.data') ? true : response.headers.has('content-length') ? false : undefined,
        beforeSend: event => event,
        integrations: [],
      }),
      handler,
    );
  });

  it('accepts arbitrary keys under `_experiments`', () => {
    withMyTraceLight(() => ({ _experiments: { someExperimentalFlag: true } }), handler);
  });

  it('accepts an undefined return, conditional or not', () => {
    withMyTraceLight(() => undefined, handler);
    withMyTraceLight(() => (flag ? { dsn } : undefined), handler);
  });

  it('accepts a pre-typed options object and spreads of it', () => {
    withMyTraceLight(() => preTypedOptions, handler);
    withMyTraceLight(() => ({ ...preTypedOptions, dsn }), handler);
  });

  it('still infers the env from the handler', () => {
    withMyTraceLight(env => {
      const envDsn: string = env.MYTRACELIGHT_DSN;
      return { dsn: envDsn };
    }, handler);
  });
});
