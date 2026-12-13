/**
 * Type tests for `mytracelightPagesPlugin` and `defineCloudflareOptions`.
 */
import { defineCloudflareOptions, mytracelightPagesPlugin } from '@mytracelight/cloudflare';
import { expectTypeOf } from 'vitest';

interface PagesEnv {
  MYTRACELIGHT_DSN: string;
}

// ---------------------------------------------------------------------------
// mytracelightPagesPlugin: explicit Env is typed, the default does not error
// ---------------------------------------------------------------------------
export const pagesPluginExplicit = mytracelightPagesPlugin<PagesEnv>(context => {
  // `env` is `PagesEnv & { ASSETS: ... }` — the workers-types Pages intersection.
  expectTypeOf(context.env.MYTRACELIGHT_DSN).toEqualTypeOf<string>();
  return { dsn: context.env.MYTRACELIGHT_DSN };
});

export const pagesPluginDefault = mytracelightPagesPlugin(context => {
  // No explicit generic: env access must not fail compilation.
  return { dsn: context.env.MYTRACELIGHT_DSN };
});

// ---------------------------------------------------------------------------
// defineCloudflareOptions: explicit Env is typed, the default does not error
// ---------------------------------------------------------------------------
interface OptionsEnv {
  MYTRACELIGHT_DSN: string;
}

export const optionsExplicit = defineCloudflareOptions<OptionsEnv>(env => {
  expectTypeOf(env).toEqualTypeOf<OptionsEnv>();
  return { dsn: env.MYTRACELIGHT_DSN };
});

export const optionsDefault = defineCloudflareOptions(env => {
  expectTypeOf(env).toBeAny();
  return { dsn: env.MYTRACELIGHT_DSN };
});

export const optionsStatic = defineCloudflareOptions({ tracesSampleRate: 1.0 });
