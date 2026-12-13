const x = 'first';
const y = 'second';

MyTraceLight.captureMessage(MyTraceLight.parameterize`This is a log statement with ${x} and ${y} params`);
