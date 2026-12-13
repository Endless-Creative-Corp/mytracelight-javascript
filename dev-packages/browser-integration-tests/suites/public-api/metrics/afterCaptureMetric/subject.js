// Store captured metrics from the afterCaptureMetric event
window.capturedMetrics = [];

const client = MyTraceLight.getClient();

client.on('afterCaptureMetric', metric => {
  window.capturedMetrics.push(metric);
});

// Capture metrics - these should be processed by beforeSendMetric
MyTraceLight.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test', original: 'value' } });
MyTraceLight.metrics.gauge('test.gauge', 42, { unit: 'millisecond', attributes: { server: 'test-1' } });

MyTraceLight.flush();
