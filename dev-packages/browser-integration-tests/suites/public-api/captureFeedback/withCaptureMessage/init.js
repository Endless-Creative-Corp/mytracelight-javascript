import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  beforeSend(event) {
    MyTraceLight.captureFeedback({
      associatedEventId: event.event_id,
      name: 'John Doe',
      email: 'john@doe.com',
      message: 'This feedback should be attached associated with the captured message',
    });
    return event;
  },
});
