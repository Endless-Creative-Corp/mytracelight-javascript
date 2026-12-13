MyTraceLight.setExtras({ extra: [] });
MyTraceLight.setExtras({ null: 0 });
MyTraceLight.setExtras({
  obj: {
    foo: ['bar', 'baz', 1],
  },
});
MyTraceLight.setExtras({ [null]: Infinity });
MyTraceLight.setExtras({ [Infinity]: 2 });

MyTraceLight.captureMessage('consecutive_calls');
