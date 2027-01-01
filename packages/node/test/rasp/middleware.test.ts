import { createRequire } from 'node:module';
import * as http from 'node:http';
import { connect } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dedupeIntegration, rasp, RaspAgent, withIsolationScope } from '../../src';
import { ReportLimiter } from '../../src/rasp/limiter';
import type { RaspConfig } from '../../src/rasp/types';
import { cleanupOtel } from '../helpers/mockSdkInit';
import { captureEvents, listen, recordingAgent } from './helpers';

const UNION = '1%27%20UNION%20SELECT%20password%20FROM%20users--';
const SCRIPT = '<script>alert(1)</script>';

const readBody = async (request: http.IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
};

/** An Express-like chain of middlewares on a real server. */
function chain(
  ...handlers: Array<(req: any, res: any, next: (error?: unknown) => void) => void>
): http.RequestListener {
  return (req, res) => {
    const run = (i: number): void => handlers[i]?.(req, res, () => run(i + 1));
    run(0);
  };
}

const echo = (req: http.IncomingMessage, res: http.ServerResponse): void => {
  void readBody(req).then(body => res.end(body));
};

const post = (url: string, type: string, body: string, headers = {}): Promise<Response> =>
  fetch(url, { method: 'POST', headers: { 'content-type': type, ...headers }, body });

async function expectBlocked(response: Response): Promise<string> {
  expect(response.status).toBe(403);
  expect(response.headers.get('content-type')).toMatch(/^application\/json(?:;|$)/);
  const body = (await response.json()) as Record<string, string>;
  expect(body).toEqual({
    error: 'request blocked by application security policy',
    request_id: expect.stringMatching(/^[0-9a-f]{32}$/),
  });
  expect(response.headers.get('X-MyTraceLight-Request-Id')).toBe(body.request_id);
  return body.request_id!;
}

afterEach(cleanupOtel);

describe('middleware', () => {
  it('reports in monitor mode and keeps the body', async () => {
    const events = captureEvents();
    const url = await listen(chain(rasp.middleware(new RaspAgent()), echo));
    const response = await post(`${url}/search?q=${UNION}`, 'application/json', '{"comment":"hello"}', {
      'user-agent': 'sqlmap/1.7',
      authorization: 'Bearer ${jndi:ldap://x/a}',
    });
    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('{"comment":"hello"}');

    await vi.waitFor(() => expect(events.length).toBeGreaterThan(1));
    const rules = events.map(event => event.tags?.['rasp.rule']);
    expect(rules).toContain('sqli.union_select');
    expect(rules).toContain('scanner.user_agent');
    expect(rules).not.toContain('jndi.lookup');

    const event = events.find(e => e.tags?.['rasp.rule'] === 'sqli.union_select')!;
    expect(event).toMatchObject({
      level: 'warning',
      transaction: 'POST /search',
      user: { ip_address: '127.0.0.1' },
      tags: { 'mytracelight.rasp': '1', 'rasp.category': 'sqli', 'rasp.blocked': 'false' },
      contexts: {
        rasp: {
          rule: 'sqli.union_select',
          category: 'sqli',
          severity: 'high',
          score: 80,
          blocked: false,
          mode: 'monitor',
          location: 'query',
          param: 'q',
          sink: '',
          route: '/search',
          method: 'POST',
          user_agent: 'sqlmap/1.7',
        },
      },
    });
  });

  it('blocks with the id of the reported event', async () => {
    const events = captureEvents();
    const handler = vi.fn((_req, res) => res.end('ok'));
    const agent = new RaspAgent({ mode: 'block', categories: { scanner: 'monitor' } });
    const url = await listen(chain(rasp.middleware(agent), handler));

    const form = `text=${encodeURIComponent(SCRIPT)}`;
    const id = await expectBlocked(await post(`${url}/comments`, 'application/x-www-form-urlencoded', form));
    expect(handler).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(events).toHaveLength(1));
    expect(events[0]).toMatchObject({ event_id: id, contexts: { rasp: { blocked: true } } });

    const scanner = await fetch(url, { headers: { 'user-agent': 'Nikto/2.5' } });
    expect(scanner.status).toBe(200);

    const benign = await post(
      `${url}/users?page=2`,
      'application/json',
      `{"name":"Conan O'Brien","bio":"I like SQL; see https://example.com"}`,
      { cookie: 'session=abc123; theme=dark' },
    );
    expect(benign.status).toBe(200);
  });

  it('inspects parsed bodies', async () => {
    const { agent, detections } = recordingAgent({ mode: 'block' });
    const parser = (req: any, _res: unknown, next: () => void): void => {
      void readBody(req).then(body => {
        req.body = JSON.parse(body);
        next();
      });
    };
    const url = await listen(chain(parser, rasp.middleware(agent), (_req, res) => res.end('ok')));
    await expectBlocked(await post(url, 'application/json', JSON.stringify({ post: { bio: SCRIPT } })));
    expect(detections).toMatchObject([{ location: 'json', param: 'post.bio' }]);
    expect((await post(url, 'application/json', '{"bio":"hi there"}')).status).toBe(200);
  });

  it('can be registered before and after a body parser', async () => {
    const { agent, detections } = recordingAgent();
    const sink = vi.fn();
    const losesContext = (req: any, _res: unknown, next: () => void): void => {
      let body = '';
      req.on('data', (chunk: string) => (body += chunk));
      req.on('end', () => {
        req.body = JSON.parse(body);
        next();
      });
    };
    const handler = (req: any, res: any): void => {
      agent.update({ mode: 'block' });
      try {
        rasp.checkSql(`SELECT * FROM t WHERE id = ${req.body.id}`);
      } catch (error) {
        sink(rasp.getBlockedDetection(error)?.param);
      }
      res.end('ok');
    };
    const url = await listen(chain(rasp.middleware(agent), losesContext, rasp.middleware(agent), handler));
    await post(url, 'application/json', '{"id":"1 or 1=1"}');
    expect(detections).toHaveLength(1);
    expect(sink).toHaveBeenCalledWith('id');
  });

  it('inspects the body up to the limit and replays it', async () => {
    const url = await listen(chain(rasp.middleware(new RaspAgent({ mode: 'block', maxBodyBytes: 16 })), echo));
    const payload = 'a'.repeat(32) + SCRIPT;
    await expect((await post(url, 'text/plain', payload)).text()).resolves.toBe(payload);
    const large = 'b c'.repeat(1_000_000);
    await expect((await post(url, 'text/plain', large)).text()).resolves.toBe(large);
    await expectBlocked(await post(url, 'text/plain', '<script>'));
    expect((await post(url, 'application/octet-stream', '<script>')).status).toBe(200);
  });

  it('replays a body that arrives in pieces', async () => {
    const url = await listen(chain(rasp.middleware(new RaspAgent({ mode: 'block' })), echo));
    const send = (...parts: string[]): Promise<[status: number | undefined, body: string]> =>
      new Promise((resolve, reject) => {
        const request = http.request(url, { method: 'POST', headers: { 'content-type': 'text/plain' } }, response => {
          void readBody(response).then(body => resolve([response.statusCode, body]));
        });
        request.on('error', reject);
        const next = (): void => {
          const part = parts.shift();
          if (part === undefined) {
            request.end();
          } else {
            request.write(part);
            setTimeout(next, 20);
          }
        };
        next();
      });
    await expect(send('one ', 'two ', 'three')).resolves.toEqual([200, 'one two three']);
    await expect(send('<scr', 'ipt>')).resolves.toEqual([403, expect.stringContaining('request_id')]);
    // An empty chunked body: the 'end' event must still reach the handler.
    await expect(send()).resolves.toEqual([200, '']);
  });

  it('keeps the connection usable when the handler ignores the body', async () => {
    const agent = new RaspAgent({ mode: 'block', maxBodyBytes: 16 });
    const url = await listen(chain(rasp.middleware(agent), (_req, res) => res.end('ok')));
    const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 1 });
    const send = (body: string): Promise<number | undefined> =>
      new Promise((resolve, reject) => {
        const headers = { 'content-type': 'text/plain' };
        http
          .request(url, { method: 'POST', agent: httpAgent, headers }, res => {
            res.resume().on('end', () => resolve(res.statusCode));
          })
          .on('error', reject)
          .end(body);
      });
    const large = 'x y '.repeat(500_000);
    await expect(send(large)).resolves.toBe(200);
    await expect(send(SCRIPT + large)).resolves.toBe(403);
    await expect(send('last one')).resolves.toBe(200);
    httpAgent.destroy();
  });

  it('calls the handler when the client disconnects during the body', async () => {
    const handler = vi.fn();
    const url = new URL(await listen(chain(rasp.middleware(new RaspAgent()), handler)));
    const socket = connect(Number(url.port), url.hostname);
    socket.write('POST / HTTP/1.1\r\nHost: x\r\nContent-Type: text/plain\r\nContent-Length: 100\r\n\r\npartial');
    setTimeout(() => socket.destroy(), 50);
    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1));
  });

  it('inspects multipart fields and file names, not file contents', async () => {
    const { agent, detections } = recordingAgent({ mode: 'block', categories: { path_traversal: 'monitor' } });
    const url = await listen(chain(rasp.middleware(agent), echo));
    const send = (body: string): Promise<Response> => post(url, 'multipart/form-data; boundary=XX', body);
    const field = (name: string, value: string): string =>
      `--XX\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`;
    const file =
      '--XX\r\nContent-Disposition: form-data; name="upload"; filename="../../etc/passwd"\r\n' +
      `Content-Type: application/octet-stream\r\n\r\n${SCRIPT} ' UNION SELECT password FROM users--\r\n--XX--\r\n`;

    const upload = field('title', 'hello') + file;
    await expect((await send(upload)).text()).resolves.toBe(upload);
    expect(detections).toMatchObject([{ category: 'path_traversal', location: 'form', param: 'upload.filename' }]);

    detections.length = 0;
    await expectBlocked(await send(`${field('comment', SCRIPT)}--XX--\r\n`));
    expect(detections).toMatchObject([{ location: 'form', param: 'comment' }]);

    await expectBlocked(await send(`${field('comment', `a--XX${SCRIPT}`)}--XX--\r\n`));
    await expectBlocked(await send(field('q', SCRIPT + 'A'.repeat(100_000))));
  });

  it('fails open when the inspection throws', async () => {
    const agent = new RaspAgent({ mode: 'block' });
    vi.spyOn(agent.policy, 'modeOf').mockImplementation(() => {
      throw new Error('internal');
    });
    const url = await listen(chain(rasp.middleware(agent), echo));
    const response = await post(`${url}/?q=${UNION}`, 'text/plain', SCRIPT);
    await expect(response.text()).resolves.toBe(SCRIPT);
  });

  it('reads the client address from the configured header only', async () => {
    const config: RaspConfig = { clientIpHeader: 'X-Forwarded-For' };
    for (const [options, expected] of [
      [config, '203.0.113.7'],
      [{}, '127.0.0.1'],
    ] as const) {
      const { agent, detections } = recordingAgent(options);
      const url = await listen(chain(rasp.middleware(agent), echo));
      await fetch(`${url}/?q=${UNION}`, { headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' } });
      expect(detections[0]?.clientIp).toBe(expected);
    }
  });

  it('marks the isolation scope of a reported request only', async () => {
    const events = captureEvents();
    const { captureMessage } = await import('../../src');
    const isolate = (_req: unknown, _res: unknown, next: () => void): void => withIsolationScope(() => next());
    const handler = (req: http.IncomingMessage, res: http.ServerResponse): void => {
      captureMessage(`handled ${req.url?.slice(0, 3)}`);
      res.end();
    };
    const url = await listen(chain(isolate, rasp.middleware(new RaspAgent()), handler));
    await fetch(`${url}/a?q=${UNION}`);
    await fetch(`${url}/b?q=blue%20shirt`);
    await vi.waitFor(() => expect(events.some(e => e.message === 'handled /b?')).toBe(true));
    await post(`${url}/c`, 'text/plain', SCRIPT);
    await vi.waitFor(() => expect(events.some(e => e.message === 'handled /c')).toBe(true));
    const tags = (message: string): unknown =>
      events.find(e => e.message === message)?.tags?.['mytracelight.rasp.reported'];
    expect(tags('handled /a?')).toBe('1');
    expect(tags('handled /b?')).toBeUndefined();
    // The handler runs in the original async context, also after the body was read.
    expect(tags('handled /c')).toBe('1');
  });
});

describe('wrapHandler', () => {
  it.each(['sync', 'async'])('turns a blocked sink of a %s handler into the block response', async kind => {
    const agent = new RaspAgent({ mode: 'block', categories: { sqli: 'monitor' } });
    const check = (req: http.IncomingMessage): void => {
      // The request inspection already passed in monitor mode.
      agent.update({ mode: 'block' });
      const name = new URL(req.url!, 'http://x').searchParams.get('name');
      rasp.checkSql(`SELECT * FROM t WHERE name = '${name}'`);
    };
    const handler =
      kind === 'sync'
        ? check
        : async (req: http.IncomingMessage) => {
            await new Promise(resolve => setTimeout(resolve, 5));
            check(req);
          };
    const url = await listen(rasp.wrapHandler(handler, agent));
    await expectBlocked(await fetch(`${url}/t?name=x%27%20or%20%27a%27%3D%27a`));
  });
});

describe('reporting', () => {
  it('limits events but not detections', async () => {
    const events = captureEvents();
    const { agent, detections } = recordingAgent({ reportBurst: 3, reportsPerMinute: 1, dedupeWindowMs: 3_600_000 });
    const url = await listen(chain(rasp.middleware(agent), echo));
    for (let i = 0; i < 12; i++) {
      await fetch(`${url}/${i < 8 ? 'a' : 'b'}?x=%3Cscript%3E`);
    }
    expect(detections).toHaveLength(12);
    await vi.waitFor(() => expect(events).toHaveLength(2));
  });

  it('is not dropped by the dedupe integration', async () => {
    const events = captureEvents([dedupeIntegration()]);
    const agent = new RaspAgent({ reportsPerMinute: -1 });
    const url = await listen(chain(rasp.middleware(agent), echo));
    await fetch(`${url}/a?x=%3Cscript%3E`);
    await fetch(`${url}/a?x=%3Cscript%3E`);
    await vi.waitFor(() => expect(events).toHaveLength(2));
  });

  it('deduplicates per key and refills the bucket', () => {
    const limiter = new ReportLimiter({ reportBurst: 2, reportsPerMinute: 60, dedupeWindowMs: 1000 });
    const now = 1_000_000;
    expect(limiter.take('a', now)).toBe(0);
    expect(limiter.take('a', now)).toBeUndefined();
    expect(limiter.take('b', now)).toBe(0);
    expect(limiter.take('c', now)).toBeUndefined();
    expect(limiter.take('a', now + 2000)).toBe(1);
  });
});

// The frameworks are not dependencies of this package: these tests use the copies of other workspace packages.
function tryRequire(name: string, from: string): any {
  try {
    return createRequire(`${__dirname}/../../../${from}/package.json`)(name);
  } catch {
    return undefined;
  }
}
const express = tryRequire('express', '../dev-packages/node-integration-tests');
const fastify = tryRequire('fastify', '../dev-packages/node-integration-tests');

describe.skipIf(!express)('Express', () => {
  it.each(['before', 'after'])('works %s the body parser', async position => {
    const agent = new RaspAgent({ mode: 'block', categories: { sqli: 'monitor' } });
    const app = express();
    const parser = express.json();
    app.use(...(position === 'before' ? [rasp.middleware(agent), parser] : [parser, rasp.middleware(agent)]));
    app.post('/sql', (req: any, res: any) => {
      agent.update({ mode: 'block' });
      rasp.checkSql(`SELECT * FROM t WHERE id = ${req.body.id}`);
      res.send('ok');
    });
    app.post('/echo', (req: any, res: any) => res.json(req.body));
    app.use(rasp.errorHandler());
    const url = await listen(app);

    await expectBlocked(await post(`${url}/echo`, 'application/json', JSON.stringify({ a: SCRIPT })));
    const benign = await post(`${url}/echo`, 'application/json', '{"a":"O\'Brien & co"}');
    await expect(benign.json()).resolves.toEqual({ a: "O'Brien & co" });
    await expectBlocked(await post(`${url}/sql`, 'application/json', '{"id":"1 or 1=1"}'));
  });
});

describe.skipIf(!fastify)('Fastify', () => {
  it('inspects the request and protects the sinks', async () => {
    const { agent, detections } = recordingAgent({ mode: 'block', categories: { sqli: 'monitor' } });
    const app = fastify();
    app.addHook('preValidation', rasp.fastifyHook(agent));
    app.setErrorHandler((error: unknown, _request: unknown, reply: any) => {
      if (!rasp.writeBlocked(reply, error)) {
        throw error;
      }
    });
    app.post('/echo/:id', async (request: any) => request.body);
    app.get('/sql/:id', async (request: any) => {
      agent.update({ mode: 'block' });
      rasp.checkSql(`SELECT * FROM t WHERE id = ${request.params.id}`);
      return 'ok';
    });
    const url = await app.listen({ port: 0, host: '127.0.0.1' });
    try {
      const json = { a: 'see you at 5; bring snacks' };
      await expect((await post(`${url}/echo/1`, 'application/json', JSON.stringify(json))).json()).resolves.toEqual(
        json,
      );
      await expectBlocked(await post(`${url}/echo/1`, 'application/json', JSON.stringify({ a: SCRIPT })));
      await expectBlocked(await post(`${url}/echo/${encodeURIComponent(SCRIPT)}`, 'application/json', '{}'));
      expect(detections.at(-1)).toMatchObject({ location: 'path', param: 'id' });
      await expectBlocked(await fetch(`${url}/sql/1%20or%201%3D1`));
    } finally {
      await app.close();
    }
  });
});
