import type { Route } from './+types/headers';

export function loader({ request }: Route.LoaderArgs) {
  return Response.json({
    'mytracelight-trace': request.headers.get('mytracelight-trace'),
    baggage: request.headers.get('baggage'),
  });
}
