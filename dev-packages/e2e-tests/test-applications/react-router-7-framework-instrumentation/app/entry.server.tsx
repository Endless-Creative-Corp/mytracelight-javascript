import '../instrument.mjs';
import { createReadableStreamFromReadable } from '@react-router/node';
import * as MyTraceLight from '@mytracelight/react-router';
import { renderToPipeableStream } from 'react-dom/server';
import { ServerRouter } from 'react-router';
import { type HandleErrorFunction } from 'react-router';

const ABORT_DELAY = 5_000;

const handleRequest = MyTraceLight.createMyTraceLightHandleRequest({
  streamTimeout: ABORT_DELAY,
  ServerRouter,
  renderToPipeableStream,
  createReadableStreamFromReadable,
});

export default handleRequest;

export const handleError: HandleErrorFunction = MyTraceLight.createMyTraceLightHandleError({ logErrors: true });

export const instrumentations = [MyTraceLight.createMyTraceLightServerInstrumentation()];
