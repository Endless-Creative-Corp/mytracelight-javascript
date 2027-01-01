import type { Event, Integration } from '@mytracelight/core';
import type { AddressInfo } from 'node:net';
import * as http from 'node:http';
import { afterEach } from 'vitest';
import { RaspAgent } from '../../src/rasp/agent';
import { inspectRawBody } from '../../src/rasp/body';
import { runWithRaspContext } from '../../src/rasp/context';
import { RequestInspection } from '../../src/rasp/inspection';
import type { RaspConfig, RaspDetection } from '../../src/rasp/types';
import { mockSdkInit } from '../helpers/mockSdkInit';

export function createInspection(agent: RaspAgent, route = '/t', clientIp = '203.0.113.9'): RequestInspection {
  return new RequestInspection(agent.policy, 'POST', route, clientIp);
}

/** Runs `callback` as a request whose inputs come from a query string and a JSON body. */
export function withInputs<T>(agent: RaspAgent, query: string, callback: () => T, json = ''): T {
  const request = createInspection(agent);
  request.inspectPairs('query', query);
  inspectRawBody(request, 'application/json', json);
  return runWithRaspContext({ agent, request }, callback);
}

/** Creates an agent that records its detections. */
export function recordingAgent(config: RaspConfig = {}): { agent: RaspAgent; detections: RaspDetection[] } {
  const detections: RaspDetection[] = [];
  return { agent: new RaspAgent({ ...config, onDetection: d => detections.push(d) }), detections };
}

/** Initializes the SDK and returns the events that it would send. */
export function captureEvents(integrations: Integration[] = []): Event[] {
  const events: Event[] = [];
  mockSdkInit({
    integrations,
    beforeSend: event => {
      events.push(event);
      return event;
    },
  });
  return events;
}

const servers: http.Server[] = [];

afterEach(() => {
  servers.splice(0).forEach(server => {
    server.closeAllConnections();
    server.close();
  });
});

/** Starts a server that is closed after the test and returns its origin. */
export async function listen(handler: http.RequestListener): Promise<string> {
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
