import * as MyTraceLight from '@mytracelight/node';
import postgres from 'postgres';
import { waitForConnection } from '@mytracelight-internal/node-integration-tests';

const sql = MyTraceLight.instrumentPostgresJsSql(
  postgres({ port: 5445, user: 'test', password: 'test', database: 'test_db' }),
);

async function run() {
  await waitForConnection(() => sql`SELECT 1`);

  await MyTraceLight.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async () => {
      try {
        await sql`SELECT 1 AS one`;
        await sql.unsafe('SELECT 2 AS two');
      } finally {
        await sql.end();
      }
    },
  );
}

run();
