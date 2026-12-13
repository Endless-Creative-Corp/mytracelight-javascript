import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

const btn = document.getElementById('btn');

const myClickListener = () => {
  // eslint-disable-next-line no-console
  console.log('clicked');
};

btn.addEventListener('click', myClickListener);

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserApiErrorsIntegration({
      unregisterOriginalCallbacks: true,
    }),
  ],
});

btn.addEventListener('click', myClickListener);
