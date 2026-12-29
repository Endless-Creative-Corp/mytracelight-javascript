import { getTraceData, isObjectLike, type SerializedTraceData } from '@mytracelight/core';

/**
 * Key used to identify MyTraceLight RPC metadata in a trailing argument.
 * This enables transparent trace propagation across Cloudflare Workers RPC
 * calls (Cap'n Proto), which have no native header/metadata support.
 */
const MYTRACELIGHT_RPC_META_KEY = '__mytracelight_rpc_meta__';

interface MyTraceLightRpcMeta {
  __mytracelight_rpc_meta__: SerializedTraceData;
}

function isMyTraceLightRpcMeta(value: unknown): value is MyTraceLightRpcMeta {
  if (!isObjectLike(value) || !(MYTRACELIGHT_RPC_META_KEY in value)) {
    return false;
  }
  return isObjectLike(value[MYTRACELIGHT_RPC_META_KEY]);
}

/**
 * Appends MyTraceLight RPC metadata to an args array for trace propagation.
 * If no active trace exists, returns the original args unchanged.
 */
export function appendRpcMeta(args: unknown[]): unknown[] {
  const traceData = getTraceData();

  if (!traceData['mytracelight-trace']) {
    return args;
  }

  return [...args, { [MYTRACELIGHT_RPC_META_KEY]: traceData }];
}

/**
 * Whether the trailing argument carries MyTraceLight RPC metadata.
 *
 * Separate from {@link extractRpcMeta} because the RPC method wrappers run this check on every
 * call — including the instance's own internal method calls, which never carry metadata — and
 * must not allocate on that path.
 */
export function hasRpcMeta(args: unknown[]): boolean {
  return args.length > 0 && isMyTraceLightRpcMeta(args[args.length - 1]);
}

/**
 * Extracts MyTraceLight RPC metadata from the trailing argument of an args array.
 * Returns cleaned args (without meta) and the extracted trace data if found.
 */
export function extractRpcMeta<T extends unknown[]>(
  args: T,
): {
  args: T;
  rpcMeta?: SerializedTraceData;
} {
  if (args.length === 0) {
    return { args };
  }

  const last = args[args.length - 1];
  if (isMyTraceLightRpcMeta(last)) {
    return {
      args: args.slice(0, -1) as T,
      rpcMeta: last.__mytracelight_rpc_meta__,
    };
  }

  return { args };
}
