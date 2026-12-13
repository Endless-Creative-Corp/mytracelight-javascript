import * as MyTraceLight from '@mytracelight/browser';
import { makeMultiplexedTransport } from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: makeMultiplexedTransport(MyTraceLight.makeFetchTransport, ({ getEvent }) => {
    const event = getEvent('event');

    if (event.tags.to === 'a') {
      return ['https://public@dsn.ingest.mytracelight.my.id/1337'];
    } else if (event.tags.to === 'b') {
      return ['https://public@dsn.ingest.mytracelight.my.id/1337'];
    } else {
      throw new Error('Unknown destination');
    }
  }),
});
