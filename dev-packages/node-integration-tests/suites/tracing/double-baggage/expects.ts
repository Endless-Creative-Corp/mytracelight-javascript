import { expect } from 'vitest';
import { extractTraceparentData, parseBaggageHeader, TRACEPARENT_REGEXP } from '@mytracelight/core';

export function expectNoDuplicateMyTraceLightBaggageKeys(baggage: string | string[] | undefined): void {
  expect(baggage).toBeDefined();
  const baggageStr = Array.isArray(baggage) ? baggage.join(',') : (baggage as string);
  const mytracelightEntries = baggageStr.split(',').filter(entry => entry.trim().startsWith('mytracelight-'));
  const mytracelightKeyNames = mytracelightEntries.map(entry => entry.trim().split('=')[0]);
  const uniqueKeyNames = [...new Set(mytracelightKeyNames)];
  expect(mytracelightKeyNames).toEqual(uniqueKeyNames);
}

export function expectConsistentTraceId(headers: Record<string, string | string[] | undefined>): void {
  const mytracelightTrace = headers['mytracelight-trace'];
  expect(mytracelightTrace).toMatch(TRACEPARENT_REGEXP);

  const mytracelightTraceData = extractTraceparentData(mytracelightTrace as string)!;
  expect(mytracelightTraceData.traceId).toMatch(/^[a-f\d]{32}$/);

  const baggage = parseBaggageHeader(headers['baggage']);

  const baggageTraceId = baggage!['mytracelight-trace_id'];
  expect(baggageTraceId).toBeDefined();
  expect(baggageTraceId).toMatch(/^[a-f\d]{32}$/);

  expect(mytracelightTraceData.traceId).toEqual(baggageTraceId);
}

export function expectUserSetTraceId(headers: Record<string, string | string[] | undefined>): void {
  const xMyTraceLightTrace = extractTraceparentData(headers['x-tracedata-mytracelight-trace'] as string);
  const mytracelightTrace = extractTraceparentData(headers['mytracelight-trace'] as string);
  expect(xMyTraceLightTrace?.traceId).toBe(mytracelightTrace?.traceId);

  const xBaggage = parseBaggageHeader(headers['x-tracedata-baggage']);
  const baggage = parseBaggageHeader(headers['baggage']);
  expect(xBaggage).toEqual(baggage);
}
