import * as MyTraceLight from '@mytracelight/react-router';

export function loader() {
  MyTraceLight.logger.info('react-router server log', { route: 'logs' });
  return Response.json({ logged: true });
}
