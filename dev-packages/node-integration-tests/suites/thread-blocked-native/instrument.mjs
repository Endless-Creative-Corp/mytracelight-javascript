import * as MyTraceLight from '@mytracelight/node';
import { eventLoopBlockIntegration } from '@mytracelight/node-native';

MyTraceLight.init({
  debug: true,
  dsn: process.env.MYTRACELIGHT_DSN,
  release: '1.0',
  integrations: [eventLoopBlockIntegration()],
});
