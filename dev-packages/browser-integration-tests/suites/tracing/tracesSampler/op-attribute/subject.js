MyTraceLight.startSpan({ name: 'span-with-unsampled-op', op: 'other.op' }, () => {});
MyTraceLight.startSpan({ name: 'span-with-sampled-op', op: 'custom.op' }, () => {});
