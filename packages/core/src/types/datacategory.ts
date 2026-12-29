// This type is used in various places like Client Reports and Rate Limit Categories
export type DataCategory =
  // Reserved and only used in edgecases, unlikely to be ever actually used
  | 'default'
  // Error events
  | 'error'
  // Transaction type event
  | 'transaction'
  // Replay type event
  | 'replay'
  // Events with `event_type` csp, hpkp, expectct, expectstaple
  | 'security'
  // Attachment bytes stored (unused for rate limiting)
  | 'attachment'
  // Session update events
  | 'session'
  // SDK internal event, like client_reports
  | 'internal'
  // Profile event type
  | 'profile'
  // Check-in event (monitor)
  | 'monitor'
  // Feedback type event (v2)
  | 'feedback'
  // Span
  | 'span'
  // Log event
  | 'log_item'
  // Log bytes stored (unused for rate limiting)
  | 'log_byte'
  // Metric event
  | 'trace_metric'
  // Unknown data category
  | 'unknown';
