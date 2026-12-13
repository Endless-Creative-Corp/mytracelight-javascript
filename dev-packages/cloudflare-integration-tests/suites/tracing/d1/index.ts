import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  DB: D1Database;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,

    tracesSampleRate: 1.0,
  }),
  {
    async fetch(request, env, _ctx) {
      const url = new URL(request.url);
      const db = env.DB;

      if (url.pathname === '/init') {
        await db.exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT)');
        await db.prepare('INSERT INTO users (name) VALUES (?)').bind('Alice').run();
        return new Response('Initialized');
      }

      if (url.pathname === '/query') {
        const result = await db.prepare('SELECT * FROM users WHERE name = ?').bind('Alice').first();
        return Response.json(result);
      }

      return new Response('OK');
    },
  } satisfies ExportedHandler<Env>,
);
