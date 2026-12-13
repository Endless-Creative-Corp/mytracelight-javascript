import { mytracelightBeforeResponseMiddleware } from '@mytracelight/solidstart';
import { createMiddleware } from '@solidjs/start/middleware';

export default createMiddleware({
  onBeforeResponse: [mytracelightBeforeResponseMiddleware()],
});
