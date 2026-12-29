# Changelog

## 1.0.0

First MyTraceLight release.

Names that the SDKs use:

- Trace propagation: the `mytracelight-trace` header and `mytracelight-*` baggage members. To continue a trace between two
  services, use a MyTraceLight SDK on both sides, or W3C `traceparent` (`propagateTraceparent: true`).
- Span, log and metric attributes: `mytracelight.*`, for example `mytracelight.op` and `mytracelight.origin`. The constants
  are in `@mytracelight/conventions`.
- Requests: `X-MyTraceLight-Auth`, `X-MyTraceLight-Rate-Limits`, `application/x-mytracelight-envelope` and the
  `mytracelight_key`, `mytracelight_version` and `mytracelight_client` query parameters.
- Debug IDs: `_mytracelightDebugIds`, `_mytracelightDebugIdIdentifier` and the `mytracelight-dbid-<id>` marker, which the
  bundler plugins and `mytracelight-cli` write and the SDKs read.
- Organization tokens for the bundler plugins start with `mtlorg_`.
