import * as MyTraceLight from '@mytracelight/node';

async function run() {
  const { createApolloServer } = await import('../../apollo-server.mjs');
  const server = createApolloServer();

  await MyTraceLight.startSpan({ name: 'test span name' }, async span => {
    for (let i = 1; i < 10; i++) {
      // Ref: https://www.apollographql.com/docs/apollo-server/testing/testing/#testing-using-executeoperation
      await server.executeOperation({
        query: `query GetHello${i} {hello}`,
      });
    }

    setTimeout(() => {
      span.end();
      server.stop();
    }, 500);
  });
}

run();
