// Only `tsc` in `test:build` reads this file. Nothing runs it.
import * as MyTraceLight from '@mytracelight/node';
import { Hono } from 'hono';

type AppEnv = { Bindings: { E2E_TEST_DSN: string }; Variables: { user: string } };

const app = new Hono<AppEnv>();
app.use(MyTraceLight.honoMiddleware(app));
app.use('*', MyTraceLight.honoMiddleware(app));

const api = app.basePath('/api');
api.use(MyTraceLight.honoMiddleware(api));
