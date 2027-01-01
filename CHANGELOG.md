# Changelog

## 1.1.0

- `@mytracelight/node`: runtime protection (`rasp`). Middleware for Express and Connect, a Fastify hook and a wrapper for `node:http` detect attacks in requests; checks guard SQL, shell, file and URL sinks. It reports by default (`monitor`) and rejects attacks in `block` mode. Nothing is active until you add it.
- `@mytracelight/node`: decoys. Paths and API keys no legitimate client uses, from your MyTraceLight settings; using one is reported as a critical detection.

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
