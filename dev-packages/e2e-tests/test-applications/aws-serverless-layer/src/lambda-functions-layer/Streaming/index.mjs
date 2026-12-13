import * as MyTraceLight from '@mytracelight/aws-serverless';

export const handler = awslambda.streamifyResponse(async (event, responseStream, context) => {
  MyTraceLight.startSpan({ name: 'manual-span', op: 'test' }, async () => {
    responseStream.write('Hello, world!');
    responseStream.end();
  });
});
