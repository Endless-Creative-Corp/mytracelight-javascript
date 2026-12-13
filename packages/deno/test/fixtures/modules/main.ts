import * as MyTraceLight from '../../../build/esm/index.js';

MyTraceLight.init({
  dsn: 'https://username@domain/123',
  defaultIntegrations: false,
  integrations: [MyTraceLight.modulesIntegration()],
  beforeSend(event) {
    // oxlint-disable-next-line no-console
    console.log(JSON.stringify(event.modules));
    return null;
  },
});

MyTraceLight.captureException(new Error('test'));
await MyTraceLight.flush();
