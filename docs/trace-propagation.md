# How Trace Propagation Works in the JavaScript SDKs

Trace propagation describes how and when traceId & spanId are set and send for various types of events.
How this behaves varies a bit from Browser to Node SDKs.

## Node SDKs (OpenTelemetry based)

In the Node SDK and related OpenTelemetry-based SDKs, trace propagation works as follows:

### Tracing disabled, no incoming trace

```mermaid
flowchart LR
  P["getPropagationContext()<br/>traceId: ABC (generated)"]
  P --> T["mytracelight-trace: ABC-randomSpanId"] --> H{{outgoing HTTP}}
  P --> C["contexts.trace<br/>trace_id: ABC<br/>span_id: randomSpanId<br/>parent_span_id: undefined"] --> E{{error event}}
```

### Tracing disabled, incoming trace

```mermaid
flowchart LR
  I["mytracelight-trace: XYZ-UVW-1"] --> S["getActiveSpan()<br/>traceId: XYZ<br/>spanId: UVW<br/>isRemote: true<br/>sampled: true"]
  S --> T["mytracelight-trace: XYZ-randomSpanId-1"] --> H{{outgoing HTTP}}
  S --> C["contexts.trace<br/>trace_id: XYZ<br/>span_id: randomSpanId<br/>parent_span_id: UVW"] --> E{{error event}}
```

### Tracing enabled, no incoming trace

```mermaid
flowchart LR
  N["getActiveSpan(): undefined"] -.-> A(["startSpan"]) --> S["getActiveSpan()<br/>traceId: XYZ (generated)<br/>spanId: UVW (generated)<br/>isRemote: false<br/>sampled: true"]
  S --> T["mytracelight-trace: XYZ-UVW-1"] --> H{{outgoing HTTP}}
  S --> C["contexts.trace<br/>trace_id: XYZ<br/>span_id: UVW<br/>parent_span_id: undefined"] --> E{{error event}}
```

### Tracing enabled, incoming trace

```mermaid
flowchart LR
  I["mytracelight-trace: XYZ-UVW-1"] --> R["getActiveSpan()<br/>traceId: XYZ<br/>spanId: UVW<br/>isRemote: true<br/>sampled: true"] --> A(["startSpan"])
  A --> S["getActiveSpan()<br/>traceId: XYZ<br/>parentSpanId: UVW<br/>spanId: ABC (generated)<br/>isRemote: false<br/>sampled: true"]
  S --> T["mytracelight-trace: XYZ-ABC-1"] --> H{{outgoing HTTP}}
  S --> C["contexts.trace<br/>trace_id: XYZ<br/>span_id: ABC<br/>parent_span_id: UVW"] --> E{{error event}}
```

## Browser/Other SDKs

TODO
