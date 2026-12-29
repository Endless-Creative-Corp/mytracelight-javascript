import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ request }) => {
  return Response.json({
    mytracelightTrace: request.headers.get('mytracelight-trace'),
    baggage: request.headers.get('baggage'),
  });
};
