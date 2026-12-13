import * as MyTraceLight from '@mytracelight/node';
import { eventLoopBlockIntegration } from '@mytracelight/node-native';
import * as assert from 'assert';
import * as crypto from 'crypto';

setTimeout(() => {
  process.exit();
}, 10000);

MyTraceLight.init({
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});

function longWork() {
  // This loop will run almost indefinitely
  for (let i = 0; i < 2000000000; i++) {
    const salt = crypto.randomBytes(128).toString('base64');
    const hash = crypto.pbkdf2Sync('myPassword', salt, 10000, 512, 'sha512');
    assert.ok(hash);
  }
}

setTimeout(() => {
  longWork();
}, 1000);
