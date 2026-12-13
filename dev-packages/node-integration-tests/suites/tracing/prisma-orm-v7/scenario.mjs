import { PrismaPg } from '@prisma/adapter-pg';
import * as MyTraceLight from '@mytracelight/node';
import { randomBytes } from 'crypto';
import { PrismaClient } from './prisma/generated/prisma/client.js';

const connectionString = 'postgresql://prisma:prisma@localhost:5435/tests';

async function run() {
  await MyTraceLight.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async span => {
      const adapter = new PrismaPg({ connectionString });
      const client = new PrismaClient({ adapter });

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
