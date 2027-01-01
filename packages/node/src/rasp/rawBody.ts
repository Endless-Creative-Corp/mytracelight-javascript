import { AsyncResource } from 'node:async_hooks';
import { IncomingMessage } from 'node:http';
import { decodePrefix } from './body';

/** Whether nobody has read the request body yet, so that `peekBody` can. */
export function isBodyUnread(request: unknown): request is IncomingMessage {
  // Only HTTP/1 requests: `complete`, which tells that the whole body arrived, means something else for HTTP/2.
  if (!(request instanceof IncomingMessage) || request.destroyed) {
    return false;
  }
  const { headers, readableFlowing, readableDidRead } = request;
  const hasBody = headers['transfer-encoding'] !== undefined || Number(headers['content-length']) > 0;
  const isEncoded = !/^(?:identity)?$/i.test(headers['content-encoding'] ?? '');
  return (
    hasBody && !isEncoded && readableFlowing === null && !readableDidRead && request.listenerCount('readable') === 0
  );
}

/**
 * Reads the first `limit` bytes of the body and puts them back into the stream, so that the application can still read
 * the whole body. Calls `callback` exactly once.
 */
export function peekBody(request: IncomingMessage, limit: number, callback: (body: string) => void): void {
  // Stream events run in the async context of the connection: without this, the application would lose the active span,
  // the isolation scope and its own request context.
  const callbackInContext = AsyncResource.bind(callback);
  const chunks: Buffer[] = [];
  let size = 0;

  const finish = (): void => {
    request.off('readable', onReadable);
    request.off('error', finish);
    request.off('close', finish);
    const body = Buffer.concat(chunks);
    // This must happen in the same tick as the last `read`: afterwards the stream may have ended.
    if (size && !request.destroyed && !request.readableEnded) {
      request.unshift(body);
    }
    // The stream only returns to its initial state in the next tick after the last 'readable' listener is removed.
    setImmediate(() => callbackInContext(decodePrefix(body, limit)));
  };

  const onReadable = (): void => {
    // Without data, `read` would end the stream before the application listens to it.
    while (size < limit && request.readableLength > 0) {
      const chunk = request.read() as Buffer | string | null;
      if (chunk === null) {
        break;
      }
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk, request.readableEncoding ?? 'utf8') : chunk;
      chunks.push(buffer);
      size += buffer.length;
    }
    if (size >= limit || request.complete) {
      finish();
    }
  };

  request.on('readable', onReadable);
  request.on('error', finish);
  request.on('close', finish);
}

/** Discards what is left of the body, as Node does for bodies that nobody read, so that the connection stays usable. */
export function discardUnreadBody(request: unknown): void {
  if (request instanceof IncomingMessage && !request.readableEnded && !request.destroyed && !request.readableFlowing) {
    request.resume();
  }
}
