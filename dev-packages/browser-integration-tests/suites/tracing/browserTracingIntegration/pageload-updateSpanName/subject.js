const activeSpan = MyTraceLight.getActiveSpan();
const rootSpan = activeSpan && MyTraceLight.getRootSpan(activeSpan);

MyTraceLight.updateSpanName(rootSpan, 'new name');
