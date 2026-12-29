import * as MyTraceLight from '@mytracelight/node';
import { disableBlockDetectionForCallback, eventLoopBlockIntegration } from '@mytracelight/node-native';
import { longWork, longWorkOther } from './long-work.js';

global._mytracelightDebugIds = { [new Error().stack]: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaa' };

setTimeout(() => {
  process.exit();
}, 15000);

MyTraceLight.init({
  debug: true,
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});

setTimeout(() => {
  disableBlockDetectionForCallback(() => {
    // This wont be captured
    longWork();
  });

  setTimeout(() => {
    // But this will be captured
    longWorkOther();
  }, 2000);
}, 2000);
