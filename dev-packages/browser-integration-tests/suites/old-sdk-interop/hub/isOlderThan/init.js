import * as MyTraceLight from '@mytracelight/browser';

/**
 * This simulates an SDK that still uses hubs setting itself up on the global __MYTRACELIGHT__ carrier.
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
