import * as MyTraceLight from '@mytracelight/node';

async function run() {
  MyTraceLight.addBreadcrumb({ message: 'manual breadcrumb' });

  await fetch(`${process.env.SERVER_URL}/api/v0`).then(res => res.text());
  await fetch(`${process.env.SERVER_URL}/api/v1`).then(res => res.text());

  MyTraceLight.captureException(new Error('foo'));
}

run();
