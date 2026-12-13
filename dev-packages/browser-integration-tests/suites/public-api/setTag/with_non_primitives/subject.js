MyTraceLight.setTag('tag_1', {});
MyTraceLight.setTag('tag_2', []);
MyTraceLight.setTag('tag_3', ['a', new Map()]);
MyTraceLight.setTag('tag_4');
MyTraceLight.setTag('tag_5', () => {});

MyTraceLight.captureMessage('non_primitives');
