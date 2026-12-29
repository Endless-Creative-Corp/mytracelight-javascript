import { defineEventHandler, getHeader } from '#imports';

export default defineEventHandler(event => ({
  'mytracelight-trace': getHeader(event, 'mytracelight-trace'),
  baggage: getHeader(event, 'baggage'),
}));
