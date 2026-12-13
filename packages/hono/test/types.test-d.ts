import { honoMiddleware } from '@mytracelight/server-utils';
import { Hono } from 'hono';
import type { Hono as Hono5 } from 'hono-5';
import { describe, it } from 'vitest';
import { mytracelight as mytracelightBun } from '../src/bun/middleware';
import { mytracelight as mytracelightCloudflare } from '../src/cloudflare/middleware';
import { mytracelight as mytracelightDeno } from '../src/deno/middleware';
import { mytracelight as mytracelightNode } from '../src/node/middleware';

type AppEnv = { Bindings: { MYTRACELIGHT_DSN: string }; Variables: { user: string } };

declare const app5: Hono5<AppEnv>;

const dsn = 'https://public@dsn.ingest.mytracelight.my.id/1337';

describe('Hono 4', () => {
  it('accepts honoMiddleware(app)', () => {
    const app = new Hono<AppEnv>();
    app.use(honoMiddleware(app));

    const api = app.basePath('/api');
    api.use(honoMiddleware(api));
  });

  it('accepts mytracelight(app) from each runtime entry', () => {
    const app = new Hono<AppEnv>();
    app.use(mytracelightNode(app));
    app.use(mytracelightBun(app, { dsn }));
    app.use(mytracelightDeno(app, { dsn }));
    app.use(mytracelightCloudflare(app, env => ({ dsn: env.MYTRACELIGHT_DSN })));

    const api = app.basePath('/api');
    api.use(mytracelightNode(api));
  });
});

describe('Hono 5', () => {
  it('accepts honoMiddleware(app)', () => {
    app5.use(honoMiddleware(app5));

    const api = app5.basePath('/api');
    api.use(honoMiddleware(api));
  });

  // In this package, `mytracelight()` gets its `Hono` type from Hono 4. That class has private members, so a
  // Hono 5 app cannot match it. In a real Hono 5 app, `mytracelight()` gets the Hono 5 types.
  it('rejects mytracelight(app) here, because `hono` is Hono 4 in this package', () => {
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(mytracelightNode(app5));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(mytracelightBun(app5, { dsn }));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(mytracelightDeno(app5, { dsn }));
    // @ts-expect-error -- Hono 5 app, Hono 4 types
    app5.use(mytracelightCloudflare(app5, env => ({ dsn: env.MYTRACELIGHT_DSN })));
  });
});
