import * as MyTraceLight from '@mytracelight/node';
import { eventLoopBlockIntegration } from '@mytracelight/node-native';
import { longWork } from './long-work.js';

global._mytracelightDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 10000);

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration({ maxEventsPerHour: 2 })],
});

setTimeout(() => {
  longWork();
}, 1000);

setTimeout(() => {
  longWork();
}, 4000);
