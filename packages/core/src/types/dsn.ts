/** Supported MyTraceLight transport protocols in a Dsn. */
export type DsnProtocol = 'http' | 'https';

/** Primitive components of a Dsn. */
export interface DsnComponents {
  /** Protocol used to connect to MyTraceLight. */
  protocol: DsnProtocol;
  /** Public authorization key. */
  publicKey?: string;
  /** Private authorization key (deprecated, optional). */
  pass?: string;
  /** Hostname of the MyTraceLight instance. */
  host: string;
  /** Port of the MyTraceLight instance. */
  port?: string;
  /** Sub path/ */
  path?: string;
  /** Project ID */
  projectId: string;
}

/** Anything that can be parsed into a Dsn. */
export type DsnLike = string | DsnComponents;
