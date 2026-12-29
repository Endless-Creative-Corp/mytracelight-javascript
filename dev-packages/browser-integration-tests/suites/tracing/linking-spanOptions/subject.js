const rootSpan1 = MyTraceLight.startInactiveSpan({ name: 'rootSpan1' });
rootSpan1.end();

const rootSpan2 = MyTraceLight.startInactiveSpan({ name: 'rootSpan2' });
rootSpan2.end();

MyTraceLight.startSpan(
  {
    name: 'rootSpan3',
    links: [
      { context: rootSpan1.spanContext() },
      { context: rootSpan2.spanContext(), attributes: { 'mytracelight.link.type': 'previous_trace' } },
    ],
  },
  async () => {
    MyTraceLight.startSpan({ name: 'childSpan3.1' }, async childSpan1 => {
      childSpan1.end();
    });
  },
);
