const chicken = {};
const egg = { contains: chicken };
chicken.lays = egg;

MyTraceLight.startSpan({ name: 'circular_object_test_transaction', attributes: { chicken, count: 42 } }, () => {
  MyTraceLight.startSpan({ op: 'circular_object_test_span', attributes: { chicken, count: 42 } }, () => undefined);
});
