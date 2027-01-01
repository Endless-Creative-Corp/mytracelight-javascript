import { getDefaultAgent, init, RaspAgent } from './agent';
import { getBlockedDetection, RaspBlockedError } from './error';
import { errorHandler, fastifyHook, middleware, REQUEST_ID_HEADER, wrapHandler, writeBlocked } from './middleware';
import { checkUrl, fetch, httpRequest, lookup } from './outbound';
import { getRules } from './rules';
import { checkCommand, checkPath, checkSql } from './sinks';
import { exec, execFile, open, readFile, spawn } from './wrappers';

export { RaspAgent, RaspBlockedError };
export type {
  RaspAllowRule,
  RaspCategory,
  RaspConfig,
  RaspDecoys,
  RaspDetection,
  RaspLocation,
  RaspMode,
  RaspRemoteConfig,
  RaspSeverity,
  RaspSink,
  RaspSsrfPolicy,
} from './types';

/**
 * Runtime protection: inspects requests (WAF) and the operations that request data reaches (RASP). Nothing is patched
 * globally: requests are only inspected by the middlewares, and operations by the checks and wrappers below.
 *
 * @example
 *
 * ```
 * MyTraceLight.init({ dsn });
 * MyTraceLight.rasp.init({ mode: 'monitor', categories: { sqli: 'block' } });
 *
 * app.use(express.json());
 * app.use(MyTraceLight.rasp.middleware());
 * app.get('/orders', async (req, res) => {
 *   const sql = `SELECT id FROM orders WHERE ref = '${req.query.ref}'`;
 *   MyTraceLight.rasp.checkSql(sql);
 *   res.json(await db.query(sql));
 * });
 * app.use(MyTraceLight.rasp.errorHandler());
 * ```
 */
export const rasp = {
  init,
  getDefaultAgent,
  getRules,
  // Requests
  middleware,
  errorHandler,
  wrapHandler,
  fastifyHook,
  writeBlocked,
  getBlockedDetection,
  REQUEST_ID_HEADER,
  // Checks
  checkSql,
  checkCommand,
  checkPath,
  checkUrl,
  // Wrappers
  exec,
  execFile,
  spawn,
  open,
  readFile,
  fetch,
  httpRequest,
  lookup,
};
