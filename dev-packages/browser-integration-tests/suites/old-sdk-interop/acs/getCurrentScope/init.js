import * as MyTraceLight from '@mytracelight/browser';

/**
 * This simulates an relatively new v7 SDK setting acs on the __MYTRACELIGHT__ carrier.
 * see: https://github.com/getsentry/sentry-javascript/issues/12054
 */
window.__MYTRACELIGHT__ = {
  acs: {
    getCurrentScope: () => {
      return 'scope';
    },
  },
};

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
});
