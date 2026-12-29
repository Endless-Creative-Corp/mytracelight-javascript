/**
 * Attributes that holds the sample rate that was locally applied to a span.
 * If this attribute is not defined, it means that the span inherited a sampling decision.
 *
 * NOTE: Is only defined on root spans.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE = 'mytracelight.sample_rate';

/**
 * Attribute holding the sample rate of the previous trace.
 * This is used to sample consistently across subsequent traces in the browser SDK.
 *
 * Note: Only defined on root spans, if opted into consistent sampling
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_PREVIOUS_TRACE_SAMPLE_RATE = 'mytracelight.previous_trace_sample_rate';

/**
 * Use this attribute to represent the operation of a span.
 * @deprecated Use `MYTRACELIGHT_OP` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_OP = 'mytracelight.op';

/**
 * Use this attribute to represent the origin of a span.
 * @deprecated Use `MYTRACELIGHT_ORIGIN` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN = 'mytracelight.origin';

/**
 * Holds the human-readable span status message (e.g. set via
 * `span.setStatus({ code, message })`).
 *
 * Streamed (v2) span statuses are reduced to `ok`/`error`, so we preserve the
 * message as an attribute instead of dropping it. This mirrors the attribute
 * MyTraceLight's OTLP ingestion uses for the same purpose.
 * @deprecated Use `MYTRACELIGHT_STATUS_MESSAGE` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_STATUS_MESSAGE = 'mytracelight.status.message';

/**
 * The reason why an idle span finished.
 * @deprecated Use `MYTRACELIGHT_IDLE_SPAN_FINISH_REASON` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_IDLE_SPAN_FINISH_REASON = 'mytracelight.idle_span_finish_reason';

/** The unit of a measurement, which may be stored as a TimedEvent. */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_MEASUREMENT_UNIT = 'mytracelight.measurement_unit';

/** The value of a measurement, which may be stored as a TimedEvent. */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_MEASUREMENT_VALUE = 'mytracelight.measurement_value';

/**
 * The release version of the application
 * @deprecated Use `MYTRACELIGHT_RELEASE` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_RELEASE = 'mytracelight.release';
/**
 * The environment name (e.g., "production", "staging", "development")
 * @deprecated Use `MYTRACELIGHT_ENVIRONMENT` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ENVIRONMENT = 'mytracelight.environment';
/**
 * The segment name (e.g., "GET /users")
 * @deprecated Use `MYTRACELIGHT_SEGMENT_NAME` `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SEGMENT_NAME = 'mytracelight.segment.name';
/**
 * The id of the segment that this span belongs to.
 * @deprecated Use `MYTRACELIGHT_SEGMENT_ID` `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SEGMENT_ID = 'mytracelight.segment.id';
/**
 * The name of the MyTraceLight SDK (e.g., "mytracelight.php", "mytracelight.javascript")
 * @deprecated Use `MYTRACELIGHT_SDK_NAME` `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SDK_NAME = 'mytracelight.sdk.name';
/**
 * The version of the MyTraceLight SDK
 * @deprecated Use `MYTRACELIGHT_SDK_VERSION` `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SDK_VERSION = 'mytracelight.sdk.version';
/**
 * The list of integrations enabled in the MyTraceLight SDK (e.g., ["EventFilters", "BrowserTracing"])
 * @deprecated Use `MYTRACELIGHT_SDK_INTEGRATIONS` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SDK_INTEGRATIONS = 'mytracelight.sdk.integrations';

/**
 * The user ID
 * @deprecated Use `USER_ID` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_USER_ID = 'user.id';
/**
 * The user email
 * @deprecated Use `USER_EMAIL` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_USER_EMAIL = 'user.email';
/**
 * The user IP address
 * @deprecated Use `USER_IP_ADDRESS` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_USER_IP_ADDRESS = 'user.ip_address';
/**
 * The user username
 * @deprecated Use `USER_NAME` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_USER_USERNAME = 'user.name';

/**
 * A custom span name set by users guaranteed to be taken over any automatically
 * inferred name. This attribute is removed before the span is sent.
 *
 * @internal only meant for internal SDK usage
 * @hidden
 */
export const SEMANTIC_ATTRIBUTE_MYTRACELIGHT_CUSTOM_SPAN_NAME = 'mytracelight.custom_span_name';

/**
 * The id of the profile that this span occurred in.
 * @deprecated Use `MYTRACELIGHT_PROFILE_ID` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_PROFILE_ID = 'mytracelight.profile_id';

/**
 * @deprecated Use `MYTRACELIGHT_EXCLUSIVE_TIME` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_EXCLUSIVE_TIME = 'mytracelight.exclusive_time';

/**
 * @deprecated Use `CACHE_HIT` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_CACHE_HIT = 'cache.hit';

/**
 * @deprecated Use `CACHE_KEY` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_CACHE_KEY = 'cache.key';

/**
 * @deprecated Use `CACHE_ITEM_SIZE` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_CACHE_ITEM_SIZE = 'cache.item_size';

/**
 * @deprecated Use `HTTP_REQUEST_METHOD` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_HTTP_REQUEST_METHOD = 'http.request.method';
/**
 * @deprecated Use `URL_FULL` `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_ATTRIBUTE_URL_FULL = 'url.full';

/**
 * A span link attribute to mark the link as a special span link.
 *
 * Known values:
 * - `previous_trace`: The span links to the frontend root span of the previous trace.
 * - `next_trace`: The span links to the frontend root span of the next trace. (Not set by the SDK)
 *
 * Other values may be set as appropriate.
 * @deprecated Use `MYTRACELIGHT_LINK_TYPE` from `@mytracelight/conventions/attributes` instead.
 */
export const SEMANTIC_LINK_ATTRIBUTE_LINK_TYPE = 'mytracelight.link.type';

/**
 * =============================================================================
 * GEN AI ATTRIBUTES
 * Based on OpenTelemetry Semantic Conventions for Generative AI
 * @see https://opentelemetry.io/docs/specs/semconv/gen-ai/
 * =============================================================================
 */

/**
 * The conversation ID for linking messages across API calls.
 * For OpenAI Assistants API: thread_id
 * For LangGraph: configurable.thread_id
 * @deprecated Use `GEN_AI_CONVERSATION_ID` from `@mytracelight/conventions/attributes` instead.
 */
export const GEN_AI_CONVERSATION_ID_ATTRIBUTE = 'gen_ai.conversation.id';
