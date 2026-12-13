import { PrismaClient } from '@prisma/client';
import * as MyTraceLight from '@mytracelight/node';
import { randomBytes } from 'crypto';

async function run() {
  await MyTraceLight.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async span => {
      const client = new PrismaClient();

      await client.user.create({
        data: {
          name: 'Tilda',
          email: `tilda_${randomBytes(4).toString('hex')}@mytracelight.my.id`,
        },
      });

      await client.user.findMany();

      await client.user.deleteMany({
        where: {
          email: {
            contains: 'mytracelight.my.id',
          },
        },
      });

      setTimeout(async () => {
        span.end();
        await client.$disconnect();
      }, 500);
    },
  );
}

run();
