/* eslint-disable no-console */
import * as MyTraceLight from '@mytracelight/node';

console.log('hello');
console.log('foo');
console.log('foo2');
console.log('baz');

MyTraceLight.captureException(new Error('Test Error'));
