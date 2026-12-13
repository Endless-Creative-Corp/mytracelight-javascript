import * as MyTraceLight from '@mytracelight/nextjs';

export const GET = async () => {
  MyTraceLight.metrics.count('test.route.handler.count', 1, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Potatoes',
    },
  });
  MyTraceLight.metrics.distribution('test.route.handler.distribution', 100, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Patatas',
    },
  });
  MyTraceLight.metrics.gauge('test.route.handler.gauge', 200, {
    attributes: {
      endpoint: '/metrics/route-handler',
      'random.attribute': 'Patate',
    },
  });
  return Response.json({ message: 'Bueno' });
};
