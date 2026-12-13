// Only `tsc` in `test:build` reads this file. Nothing runs it.
import { mytracelight as mytracelightBun } from '@mytracelight/hono/bun';
import { mytracelight as mytracelightCloudflare } from '@mytracelight/hono/cloudflare';
import { mytracelight as mytracelightDeno } from '@mytracelight/hono/deno';
import { mytracelight as mytracelightNode } from '@mytracelight/hono/node';
import { Hono } from 'hono';

type AppEnv = { Bindings: { E2E_TEST_DSN: string }; Variables: { user: string } };

const dsn = 'https://public@dsn.ingest.mytracelight.my.id/1337';

const app = new Hono<AppEnv>();
app.use(mytracelightNode(app));
app.use(mytracelightBun(app, { dsn }));
app.use(mytracelightDeno(app, { dsn }));
app.use(mytracelightCloudflare(app, env => ({ dsn: env.E2E_TEST_DSN })));

const api = app.basePath('/api');
api.use(mytracelightNode(api));
