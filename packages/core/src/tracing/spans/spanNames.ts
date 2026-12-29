import {
  BROWSER_CACHE,
  BROWSER_CONNECT,
  BROWSER_DNS,
  BROWSER_DOM_CONTENT_LOADED_EVENT,
  BROWSER_LOAD_EVENT,
  BROWSER_REDIRECT,
  BROWSER_REQUEST,
  BROWSER_RESPONSE,
  BROWSER_TLS_SSL,
  BROWSER_UNLOAD_EVENT,
  CACHE_GET,
  CACHE_PUT,
  CACHE_REMOVE,
} from '@mytracelight/conventions/op';

// This file contains constants for low-cardinality span names: fallback names to be used when no
// better-suited span name is available, as well as the building blocks for derived names.
// Only relevant when span streaming is enabled.

/**
 * Fallback name for pageload spans when no better-suited span name is available.
 */
export const PAGELOAD_SPAN_NAME_FALLBACK = 'Pageload';

/**
 * Fallback name for navigation spans when no better-suited span name is available.
 */
export const NAVIGATION_SPAN_NAME_FALLBACK = 'Navigation';

/**
 * Fallback name for db spans when no better-suited span name is available.
 */
export const DB_SPAN_NAME_FALLBACK = 'Database operation';

/**
 * Fallback name for gen_ai agent spans when no better-suited span name is available.
 */
export const GEN_AI_AGENT_SPAN_NAME_FALLBACK = 'Generative AI agent operation';

/**
 * Fallback name for gen_ai model spans when no better-suited span name is available.
 */
export const GEN_AI_INFERENCE_SPAN_NAME_FALLBACK = 'Generative AI model operation';

/**
 * Fallback name for graphql spans when no better-suited span name is available.
 */
export const GRAPHQL_SPAN_NAME_FALLBACK = 'GraphQL Operation';

/**
 * Fallback name for http.(client|server) spans when no better-suited span name is available.
 */
export const HTTP_SPAN_NAME_FALLBACK = 'HTTP';

/**
 * Fallback name for messaging spans when no better-suited span name is available.
 */
export const MESSAGING_SPAN_NAME_FALLBACK = 'Messaging';

/**
 * Fallback name for mcp server spans when no better-suited span name is available.
 */
export const MCP_SERVER_SPAN_NAME_FALLBACK = 'MCP server operation';

/**
 * Fallback name for mcp notification spans when no better-suited span name is available.
 */
export const MCP_NOTIFICATION_SPAN_NAME_FALLBACK = 'MCP notification';

/**
 * Fallback name for resource spans when no better-suited span name is available.
 */
export const RESOURCE_SPAN_NAME_FALLBACK = 'Resource';

/**
 * Fallback name for router spans when no better-suited span name is available.
 */
export const ROUTER_SPAN_NAME_FALLBACK = 'Router';

/**
 * Fallback name for request handler spans when no better-suited span name is available.
 */
export const REQUEST_HANDLER_SPAN_NAME_FALLBACK = 'Request handler';

/**
 * Fallback name for serverless function execution spans when no better-suited span name is available.
 */
export const SERVERLESS_FUNCTION_SPAN_NAME_FALLBACK = 'Serverless function execution';

/**
 * Fallback name for function execution spans when no better-suited span name is available.
 */
export const FUNCTION_SPAN_NAME_FALLBACK = 'Function execution';

/**
 * Fallback name for ui.mount spans when no better-suited span name is available.
 */
export const UI_MOUNT_SPAN_NAME_FALLBACK = 'Component mount';

/**
 * Fallback name for ui.update spans when no better-suited span name is available.
 */
export const UI_UPDATE_SPAN_NAME_FALLBACK = 'Component update';

/**
 * Fallback name for ui.render spans when no better-suited span name is available.
 */
export const UI_RENDER_SPAN_NAME_FALLBACK = 'Component render';

/**
 * Fallback name for ui.unmount spans when no better-suited span name is available.
 */
export const UI_UNMOUNT_SPAN_NAME_FALLBACK = 'Component unmount';

/**
 * Fallback name for ui.resolve spans when no better-suited span name is available.
 */
export const UI_RESOLVE_SPAN_NAME_FALLBACK = 'Component resolve';

/**
 * Fallback name for ui.task spans when no better-suited span name is available.
 */
export const UI_TASK_SPAN_NAME_FALLBACK = 'UI task';

/**
 * Fallback name for ui.long_task and ui.long_animation_frame spans when no better-suited span name is available.
 */
export const UI_LONG_TASK_SPAN_NAME_FALLBACK = 'Main UI thread blocked';

/**
 * Fallback name for ui.action spans when no better-suited span name is available.
 */
export const UI_ACTION_SPAN_NAME_FALLBACK = 'UI action';

/**
 * Fallback name for ui.action.click spans when no better-suited span name is available.
 */
export const UI_ACTION_CLICK_SPAN_NAME_FALLBACK = 'Click';

/**
 * Fallback name for ui.interaction.click spans when no better-suited span name is available.
 */
export const UI_INTERACTION_CLICK_SPAN_NAME_FALLBACK = 'Click';

/**
 * Fallback name for ui.interaction.hover spans when no better-suited span name is available.
 */
export const UI_INTERACTION_HOVER_SPAN_NAME_FALLBACK = 'Hover';

/**
 * Fallback name for ui.interaction.drag spans when no better-suited span name is available.
 */
export const UI_INTERACTION_DRAG_SPAN_NAME_FALLBACK = 'Drag';

/**
 * Fallback name for ui.interaction.press spans when no better-suited span name is available.
 */
export const UI_INTERACTION_PRESS_SPAN_NAME_FALLBACK = 'Key press';

/**
 * Fallback name for ui.webvital.lcp spans when no better-suited span name is available.
 */
export const UI_WEBVITAL_LCP_SPAN_NAME_FALLBACK = 'Largest contentful paint';

/**
 * Fallback name for ui.webvital.cls spans when no better-suited span name is available.
 */
export const UI_WEBVITAL_CLS_SPAN_NAME_FALLBACK = 'Layout shift';

/**
 * Fallback name for generic ui spans when no better-suited span name is available.
 */
export const UI_SPAN_NAME_FALLBACK = 'UI';

/**
 * The `cache.operation` attribute value each cache op carries. Cache span names are
 * `cache.{{cache.operation}}`, so the op constant itself doubles as the low-cardinality span name.
 */
export const CACHE_OPERATION_NAMES = {
  [CACHE_GET]: 'get',
  [CACHE_PUT]: 'put',
  [CACHE_REMOVE]: 'remove',
} as const;

/**
 * Span names for the browser navigation timing ops, keyed by op. None of these ops has an attribute
 * template, so the static name is the only name they can get.
 */
export const BROWSER_NAVIGATION_TIMING_SPAN_NAMES = {
  [BROWSER_CACHE]: 'Cache lookup',
  [BROWSER_DNS]: 'DNS lookup',
  [BROWSER_CONNECT]: 'Connect',
  [BROWSER_TLS_SSL]: 'TLS handshake',
  [BROWSER_REDIRECT]: 'Redirect',
  [BROWSER_REQUEST]: 'Request',
  [BROWSER_RESPONSE]: 'Response',
  [BROWSER_UNLOAD_EVENT]: 'Unload event',
  [BROWSER_DOM_CONTENT_LOADED_EVENT]: 'DOMContentLoaded event',
  [BROWSER_LOAD_EVENT]: 'Load event',
} as const;
