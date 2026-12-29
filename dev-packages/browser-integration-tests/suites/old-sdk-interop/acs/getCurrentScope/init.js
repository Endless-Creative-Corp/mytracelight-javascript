import * as MyTraceLight from '@mytracelight/browser';

/**
 * This simulates another SDK version setting acs on the __MYTRACELIGHT__ carrier.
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
