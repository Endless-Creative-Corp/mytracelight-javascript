import * as MyTraceLight from '@mytracelight/browser';

/**
 * This simulates an old, pre-v8 SDK setting itself up on the global __MYTRACELIGHT__ carrier.
 * see: https://github.com/getsentry/sentry-javascript/issues/12155
 */
window.__MYTRACELIGHT__ = {
  hub: {
    isOlderThan: version => {
      return version < 7;
    },
  },
};

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});
