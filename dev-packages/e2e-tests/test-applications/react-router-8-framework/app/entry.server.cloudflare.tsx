import * as MyTraceLight from '@mytracelight/react-router/cloudflare';
import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter, type HandleErrorFunction } from 'react-router';

export default MyTraceLight.createMyTraceLightHandleRequest({
  renderToReadableStream,
  ServerRouter,
  getNonce: () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))),
});

export const handleError: HandleErrorFunction = MyTraceLight.createMyTraceLightHandleError({ logErrors: true });

export const instrumentations = [MyTraceLight.createMyTraceLightServerInstrumentation()];
