import * as MyTraceLight from '../build/esm/index.js';

MyTraceLight.init({
  dsn: 'https://1234@some-domain.com/4505526893805568',
});

MyTraceLight.addBreadcrumb({ message: 'My Breadcrumb' });

// eslint-disable-next-line no-console
console.log('App has started');

setTimeout(() => {
  Deno.exit();
}, 1_000);
