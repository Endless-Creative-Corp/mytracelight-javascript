import { createReadableStreamFromReadable } from '@react-router/node';
import * as MyTraceLight from '@mytracelight/react-router';
import { renderToPipeableStream } from 'react-dom/server';
import { ServerRouter } from 'react-router';

export default MyTraceLight.createMyTraceLightHandleRequest({
  ServerRouter,
  renderToPipeableStream,
  createReadableStreamFromReadable,
});

export const handleError = MyTraceLight.createMyTraceLightHandleError({ logErrors: false });
