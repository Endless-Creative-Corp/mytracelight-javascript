MyTraceLight.setTag('tag_1', 'foo');
MyTraceLight.setTag('tag_2', Math.PI);
MyTraceLight.setTag('tag_3', false);
MyTraceLight.setTag('tag_4', null);
MyTraceLight.setTag('tag_5', undefined);
MyTraceLight.setTag('tag_6', -1);

MyTraceLight.captureMessage('primitive_tags');
