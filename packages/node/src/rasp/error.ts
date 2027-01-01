import type { RaspDetection } from './types';

/**
 * Thrown by the sink checks in block mode.
 *
 * The message does not name the rule, because frameworks may send it to the client: see `detection` instead.
 */
export class RaspBlockedError extends Error {
  /** Express and Fastify use this as the response status, and it keeps the error out of the captured server errors. */
  public readonly statusCode: number;
  public readonly detection: RaspDetection;

  public constructor(detection: RaspDetection, statusCode: number) {
    super(`Blocked by application security policy (request id ${detection.eventId})`);
    this.name = 'RaspBlockedError';
    this.detection = detection;
    this.statusCode = statusCode;
  }
}

/** Returns the detection when `error`, or one of its causes, is a `RaspBlockedError`. */
export function getBlockedDetection(error: unknown): RaspDetection | undefined {
  return findBlockedError(error)?.detection;
}

const MAX_CAUSES = 8;

export function findBlockedError(error: unknown): RaspBlockedError | undefined {
  let current = error;
  for (let i = 0; i < MAX_CAUSES && current instanceof Error; i++) {
    if (current instanceof RaspBlockedError) {
      return current;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}
