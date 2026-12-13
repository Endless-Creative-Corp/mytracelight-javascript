/**
 * Type tests for `withMyTraceLight` with `ExportedHandler` (object) handlers.
 *
 * Regression coverage for https://github.com/getsentry/sentry-javascript/issues/18294:
 * the `env` of the options callback must be inferred from the passed handler wherever
 * possible, fall back to the explicit `Env` generic / wrangler-generated `Cloudflare.Env`,
 * and never collapse to `unknown` (which breaks compilation).
 *
 * NOTE: This tsc program intentionally has no `Cloudflare.Env` augmentation — the
 * wrangler-generated scenario lives in `suites/types/typegen/` (separate tsconfig).
 */
import { Hono } from 'hono';
import { withMyTraceLight } from '@mytracelight/cloudflare';
import { expectTypeOf } from 'vitest';

// ---------------------------------------------------------------------------
// 1. The issue reproduction: manual (exported) Env interface + `satisfies`
// ---------------------------------------------------------------------------
interface ManualEnv {
  MYTRACELIGHT_DATA_SOURCE_NAME: string;
}

export const reproduction = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<ManualEnv>();
    return { dsn: env.MYTRACELIGHT_DATA_SOURCE_NAME };
  },
  {
    fetch(_, env) {
      expectTypeOf(env).toEqualTypeOf<ManualEnv>();
      return Response.json({ env }, { status: 200 });
    },
  } satisfies ExportedHandler<ManualEnv>,
);

// The wrapped handler stays assignable to the user's handler type.
const _reproductionHandler: ExportedHandler<ManualEnv> = reproduction;

// ---------------------------------------------------------------------------
// 2. Pre-typed handler constant — env inferred from the declared handler type
// ---------------------------------------------------------------------------
interface PretypedEnv {
  MY_KV: KVNamespace;
}

const pretypedHandler: ExportedHandler<PretypedEnv> = {
  async fetch(_, env) {
    await env.MY_KV.get('key');
    return new Response('ok');
  },
};

export const pretyped = withMyTraceLight(env => {
  expectTypeOf(env).toEqualTypeOf<PretypedEnv>();
  void env.MY_KV;
  return { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' };
}, pretypedHandler);

// An annotated callback pins the env independent of the handler.
export const annotatedCallback = withMyTraceLight((env: PretypedEnv) => {
  expectTypeOf(env).toEqualTypeOf<PretypedEnv>();
  void env.MY_KV;
  return { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' };
}, pretypedHandler);

// ...including with a bare handler literal (the most common setup in the suites).
export const annotatedCallbackBareHandler = withMyTraceLight((_: PretypedEnv) => ({}), {
  async fetch(_, env) {
    expectTypeOf(env).toEqualTypeOf<PretypedEnv>();
    void env.MY_KV;
    return new Response('ok');
  },
});

// ---------------------------------------------------------------------------
// 3. Bare handler, no annotations, no `wrangler types` — env must not error
//    (falls back to `any`; with typegen it would be `Cloudflare.Env`, see typegen/)
// ---------------------------------------------------------------------------
export const bare = withMyTraceLight(
  env => {
    expectTypeOf(env).toBeAny();
    // Unknown bindings must not fail compilation when no types were generated.
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    async fetch(request, env, ctx) {
      ctx.waitUntil(Promise.resolve());
      return new Response(request.url);
    },
  },
);

// ---------------------------------------------------------------------------
// 4. Explicit `withMyTraceLight<Env>(...)` — with satisfies-typed and bare handlers
// ---------------------------------------------------------------------------
interface ExplicitEnv {
  MYTRACELIGHT_DSN: string;
}

export const explicitGeneric = withMyTraceLight<ExplicitEnv>(
  env => {
    expectTypeOf(env).toEqualTypeOf<ExplicitEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    fetch(_, env) {
      expectTypeOf(env).toEqualTypeOf<ExplicitEnv>();
      void env.MYTRACELIGHT_DSN;
      return new Response('ok');
    },
  } satisfies ExportedHandler<ExplicitEnv>,
);

export const explicitGenericBareHandler = withMyTraceLight<ExplicitEnv>(
  env => {
    expectTypeOf(env).toEqualTypeOf<ExplicitEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    fetch(_, env) {
      expectTypeOf(env).toEqualTypeOf<ExplicitEnv>();
      void env.MYTRACELIGHT_DSN;
      return new Response('ok');
    },
  },
);

// ---------------------------------------------------------------------------
// 5. Fully explicit `withMyTraceLight<Env, QueueHandlerMessage, CfHostMetadata>`
// ---------------------------------------------------------------------------
interface QueueMessage {
  userId: string;
}
interface CfMetadata {
  country: string;
}

export const fullyExplicit = withMyTraceLight<ExplicitEnv, QueueMessage, CfMetadata>(
  env => {
    expectTypeOf(env).toEqualTypeOf<ExplicitEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    async queue(batch) {
      expectTypeOf(batch).toEqualTypeOf<MessageBatch<QueueMessage>>();
      void batch.messages[0]?.body.userId;
    },
  },
);

// ---------------------------------------------------------------------------
// 6. env is inferred from non-fetch handler methods too (scheduled, queue, ...)
// ---------------------------------------------------------------------------
interface CronEnv {
  MYTRACELIGHT_DSN: string;
}

export const scheduledOnly = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<CronEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    scheduled(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
  } satisfies ExportedHandler<CronEnv>,
);

export const queueOnly = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<CronEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    queue(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
  } satisfies ExportedHandler<CronEnv>,
);

export const tailOnly = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<CronEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    tail(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
  } satisfies ExportedHandler<CronEnv>,
);

export const emailOnly = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<CronEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    email(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
  } satisfies ExportedHandler<CronEnv>,
);

// A handler with several methods still infers one consistent env.
export const mixedMethods = withMyTraceLight(
  env => {
    expectTypeOf(env).toEqualTypeOf<CronEnv>();
    return { dsn: env.MYTRACELIGHT_DSN };
  },
  {
    fetch(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
      return new Response('ok');
    },
    async queue(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
    async scheduled(_, env) {
      expectTypeOf(env).toEqualTypeOf<CronEnv>();
      void env.MYTRACELIGHT_DSN;
    },
  } satisfies ExportedHandler<CronEnv>,
);

// The options callback may also return `undefined`.
export const undefinedOptions = withMyTraceLight(() => undefined, {
  async fetch() {
    return new Response('ok');
  },
});

// ---------------------------------------------------------------------------
// 7. Hono apps: `Bindings` is inferred as the callback env and members beyond
//    `fetch` survive the wrapping
// ---------------------------------------------------------------------------
interface HonoEnv {
  MYTRACELIGHT_DSN: string;
}

const realHonoApp = new Hono<{ Bindings: HonoEnv }>();

export const realHono = withMyTraceLight(env => {
  expectTypeOf(env).toEqualTypeOf<HonoEnv>();
  return { dsn: env.MYTRACELIGHT_DSN };
}, realHonoApp);

// Members beyond `fetch` survive the wrapping.
realHono.onError(err => new Response(`Error: ${err.message}`, { status: 500 }));

// Hono apps using `Variables` (context state) still infer `Bindings` as the env.
interface HonoVariables {
  user: string;
}

const realHonoAppWithVariables = new Hono<{ Bindings: HonoEnv; Variables: HonoVariables }>();

export const realHonoWithVariables = withMyTraceLight(env => {
  expectTypeOf(env).toEqualTypeOf<HonoEnv>();
  return { dsn: env.MYTRACELIGHT_DSN };
}, realHonoAppWithVariables);

// Hono with an annotated callback and with an explicit generic.
export const realHonoAnnotated = withMyTraceLight((env: HonoEnv) => {
  expectTypeOf(env).toEqualTypeOf<HonoEnv>();
  return { dsn: env.MYTRACELIGHT_DSN };
}, realHonoApp);

export const realHonoExplicit = withMyTraceLight<HonoEnv>(env => {
  expectTypeOf(env).toEqualTypeOf<HonoEnv>();
  return { dsn: env.MYTRACELIGHT_DSN };
}, realHonoApp);

// ---------------------------------------------------------------------------
// 8. TanStack-style wrapped handlers (`ServerEntry` carries no env type):
//    an annotated callback or an explicit generic pins the env; unannotated
//    falls back to `any` here / `Cloudflare.Env` with typegen (see typegen/)
// ---------------------------------------------------------------------------
type ServerEntry = {
  fetch: (request: Request, opts?: unknown) => Promise<Response> | Response;
};

declare const tanstackHandler: ServerEntry;

export const tanstack = withMyTraceLight((env: ManualEnv) => {
  expectTypeOf(env).toEqualTypeOf<ManualEnv>();
  return { dsn: env.MYTRACELIGHT_DATA_SOURCE_NAME };
}, tanstackHandler);

export const tanstackExplicit = withMyTraceLight<ManualEnv>(env => {
  expectTypeOf(env).toEqualTypeOf<ManualEnv>();
  return { dsn: env.MYTRACELIGHT_DATA_SOURCE_NAME };
}, tanstackHandler);

export const tanstackBare = withMyTraceLight(env => {
  expectTypeOf(env).toBeAny();
  return { dsn: env.MYTRACELIGHT_DATA_SOURCE_NAME };
}, tanstackHandler);

// ---------------------------------------------------------------------------
// 9. Inferred envs are exact: the `expectTypeOf(env).toEqualTypeOf<X>()`
//    assertions above only hold for the precise interface — never for `any`,
//    `unknown`, or a wider type — so a silent fallback cannot sneak back in.
// ---------------------------------------------------------------------------
