import { captureException } from '@mytracelight/cloudflare';
import * as MyTraceLight from '@mytracelight/react-router/cloudflare';
import { renderToReadableStream } from 'react-dom/server';
import { type HandleErrorFunction, ServerRouter } from 'react-router';

export default MyTraceLight.createMyTraceLightHandleRequest({ renderToReadableStream, ServerRouter });

export const handleError: HandleErrorFunction = error => {
  captureException(error, { mechanism: { type: 'react-router', handled: false } });
};
