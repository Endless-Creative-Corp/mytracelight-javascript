const activeSpan = MyTraceLight.getActiveSpan();
const rootSpan = activeSpan && MyTraceLight.getRootSpan(activeSpan);
rootSpan?.updateName('new name');
