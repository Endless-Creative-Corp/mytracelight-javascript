import { type IncomingMessage, ServerResponse } from 'node:http';
import { getDefaultAgent, type RaspAgent } from './agent';
import { inspectParsedBody, inspectRawBody, inspectsBody } from './body';
import { type RaspContext, runWithRaspContext } from './context';
import { findBlockedError } from './error';
import { failOpen } from './failOpen';
import { RequestInspection } from './inspection';
import { formatIp } from './ip';
import { discardUnreadBody, isBodyUnread, peekBody } from './rawBody';
import type { RaspDetection } from './types';

/** Carries the request id of blocked responses. */
export const REQUEST_ID_HEADER = 'X-MyTraceLight-Request-Id';

type Headers = Record<string, string | string[] | undefined>;

/** The part of `IncomingMessage` and of the requests of Express and Connect that is used. */
export interface RaspRequest {
  method?: string;
  url?: string;
  originalUrl?: string;
  headers: Headers;
  socket?: { remoteAddress?: string };
  body?: unknown;
}

/** The part of a Fastify request that is used. */
export interface RaspFastifyRequest {
  raw: RaspRequest;
  body?: unknown;
  params?: unknown;
}

/** The part of a Fastify reply that is used. */
export interface RaspFastifyReply {
  raw: { headersSent: boolean };
  code(status: number): unknown;
  header(name: string, value: string): unknown;
  send(payload: string): unknown;
}

type NodeResponse = Pick<ServerResponse, 'headersSent' | 'setHeader' | 'end'> & { statusCode: number };

function sendBlocked(response: NodeResponse | RaspFastifyReply, status: number, requestId: string): boolean {
  if ('raw' in response ? response.raw.headersSent : response.headersSent) {
    return false;
  }
  const body = JSON.stringify({ error: 'request blocked by application security policy', request_id: requestId });
  if ('raw' in response) {
    response.code(status);
    response.header('Content-Type', 'application/json');
    response.header(REQUEST_ID_HEADER, requestId);
    response.send(body);
  } else {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json');
    response.setHeader(REQUEST_ID_HEADER, requestId);
    response.end(body);
  }
  return true;
}

/**
 * Sends the block response when `error` is a `RaspBlockedError` of a sink check. Accepts Node and Express responses and
 * Fastify replies.
 * @returns false for other errors, and when the response was already started
 */
export function writeBlocked(response: NodeResponse | RaspFastifyReply, error: unknown): boolean {
  const blocked = findBlockedError(error);
  return !!blocked && sendBlocked(response, blocked.statusCode, blocked.detection.eventId);
}

function splitUrl(request: RaspRequest): [path: string, query: string] {
  let url = request.originalUrl || request.url || '/';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
    // Absolute form, which proxies send.
    url = url.replace(/^[^:]*:\/\/[^/?]*/, '');
  }
  const separator = url.indexOf('?');
  return separator < 0 ? [url, ''] : [url.slice(0, separator), url.slice(separator + 1)];
}

function clientIp(request: RaspRequest, header: string | undefined): string {
  const value = header && request.headers[header];
  const first = String(value || '')
    .split(',', 1)[0]
    ?.trim();
  return formatIp(first) || formatIp(request.socket?.remoteAddress);
}

function inspectHead(inspection: RequestInspection, request: RaspRequest, query: string, params: unknown): void {
  // Before the path, so that detections in a route parameter carry its name.
  for (const [name, value] of Object.entries(params ?? {})) {
    if (typeof value === 'string') {
      inspection.inspectValue('path', name, value);
    }
  }
  inspection.inspectPath(inspection.route);
  inspection.inspectPairs('query', query);
  for (const [name, value] of Object.entries(request.headers)) {
    for (const item of Array.isArray(value) ? value : [value ?? '']) {
      if (name.toLowerCase() === 'cookie') {
        inspection.inspectCookies(item);
      } else {
        inspection.inspectHeader(name, item);
      }
    }
  }
}

// Remembers requests between two registrations of the middleware (before and after a body parser).
const contexts = /* @__PURE__ */ new WeakMap<object, RaspContext>();

function beginInspection(agent: RaspAgent, request: RaspRequest, params: unknown): RaspContext | undefined {
  const existing = contexts.get(request);
  if (existing) {
    return existing;
  }
  const { policy } = agent;
  const [route, query] = splitUrl(request);
  const ip = clientIp(request, policy.clientIpHeader);
  const inspection = new RequestInspection(policy, request.method ?? '', route, ip);
  if (policy.allOff || policy.skipsRequest(inspection)) {
    return undefined;
  }
  const context = { agent, request: inspection };
  contexts.set(request, context);
  inspection.checkDecoyPath();
  inspectHead(inspection, request, query, params);
  return context;
}

interface Protected {
  request: RaspRequest;
  body: unknown;
  params?: unknown;
  response: NodeResponse | RaspFastifyReply;
}

function isEmptyBody(body: unknown): boolean {
  return !body || (typeof body === 'object' && !(body instanceof Uint8Array) && Object.keys(body).length === 0);
}

/** Inspects the body, which the application's parser may have decoded already, and then calls `callback`. */
function inspectBody(
  inspection: RequestInspection,
  { request, body, response }: Protected,
  callback: () => void,
): void {
  let isWaiting = false;
  failOpen(() => {
    const { maxBodyBytes } = inspection.policy;
    const contentType = String(request.headers['content-type'] ?? '');
    if (inspection.bodyInspected || maxBodyBytes < 0) {
      return;
    }
    if (!isEmptyBody(body)) {
      inspection.bodyInspected = true;
      inspectParsedBody(inspection, contentType, body);
    } else if (inspectsBody(contentType) && isBodyUnread(request)) {
      inspection.bodyInspected = true;
      isWaiting = true;
      // Node only discards a body that the application ignores when nobody has read from it.
      const nodeResponse = 'raw' in response ? response.raw : response;
      if (nodeResponse instanceof ServerResponse) {
        nodeResponse.once('finish', () => discardUnreadBody(request));
      }
      peekBody(request, maxBodyBytes, rawBody => {
        failOpen(() => inspectRawBody(inspection, contentType, rawBody));
        callback();
      });
    }
  });
  if (!isWaiting) {
    callback();
  }
}

/** Reports the hits of the inspection and returns the detection that blocks the request, if any. */
function evaluate(context: RaspContext): RaspDetection | undefined {
  let blocking: RaspDetection | undefined;
  for (const { rule, decoyKey, ...source } of context.request.takeHits()) {
    const detection = context.agent.handleInput(rule, source, context.request, decoyKey);
    if (detection.blocked) {
      blocking ??= detection;
    }
  }
  return blocking;
}

/** Inspects a request and then either sends the block response or calls `proceed` with the inputs attached. */
function protect(agent: RaspAgent, target: Protected, proceed: () => void): void {
  const { request, params, response } = target;
  let context: RaspContext | undefined;
  failOpen(() => {
    context = beginInspection(agent, request, params);
  });
  // The context is known even when the inspection of the head failed half-way.
  const current = context ?? contexts.get(request);
  if (!current) {
    proceed();
    return;
  }

  inspectBody(current.request, target, () => {
    let isBlocked = false;
    failOpen(() => {
      const detection = evaluate(current);
      isBlocked = !!detection && sendBlocked(response, current.agent.policy.blockStatus, detection.eventId);
    });
    if (isBlocked) {
      discardUnreadBody(request);
    } else {
      runWithRaspContext(current, proceed);
    }
  });
}

/**
 * Middleware for Express, Connect and compatible frameworks. Without `agent`, it uses the default agent.
 *
 * It works before and after the body parser. Before it, the first `maxBodyBytes` of the body are read and put back.
 */
export function middleware(
  agent?: RaspAgent,
): (request: RaspRequest, response: NodeResponse, next: (error?: unknown) => void) => void {
  return function raspMiddleware(request, response, next) {
    protect(agent ?? getDefaultAgent(), { request, body: request.body, response }, () => next());
  };
}

/** Express error handler that turns a `RaspBlockedError` into the block response. Register it after the routes. */
export function errorHandler(): (
  error: unknown,
  request: unknown,
  response: NodeResponse,
  next: (error?: unknown) => void,
) => void {
  // Express recognizes error handlers by their four parameters.
  return function raspErrorHandler(error, _request, response, next) {
    if (!writeBlocked(response, error)) {
      next(error);
    }
  };
}

/** Wraps a `node:http` request handler. A `RaspBlockedError` of the handler becomes the block response. */
export function wrapHandler<Request extends IncomingMessage, Response extends ServerResponse>(
  handler: (request: Request, response: Response) => unknown,
  agent?: RaspAgent,
): (request: Request, response: Response) => void {
  return (request, response) => {
    const onError = (error: unknown): void => {
      if (!writeBlocked(response, error)) {
        throw error;
      }
    };
    const run = (): void => {
      try {
        const result = handler(request, response);
        if (result instanceof Promise) {
          void result.catch(onError);
        }
      } catch (error) {
        onError(error);
      }
    };
    const target: RaspRequest = request;
    protect(agent ?? getDefaultAgent(), { request: target, body: target.body, response }, run);
  };
}

/**
 * Hook for Fastify. Register it as `preValidation` (or `preHandler`), which runs after the body is parsed:
 * `app.addHook('preValidation', rasp.fastifyHook())`.
 */
export function fastifyHook(
  agent?: RaspAgent,
): (request: RaspFastifyRequest, reply: RaspFastifyReply, done: () => void) => void {
  return function raspHook(request, reply, done) {
    const { raw, body, params } = request;
    protect(agent ?? getDefaultAgent(), { request: raw, body, params, response: reply }, () => done());
  };
}
