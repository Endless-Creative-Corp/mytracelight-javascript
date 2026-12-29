import * as MyTraceLight from '@mytracelight/node';

// Another SDK in this process (e.g. the Next.js Edge Runtime SDK) sends to MyTraceLight without suppressing our tracing
const mytracelightUrl = `${process.env.SERVER_URL}/api/1337/envelope/?mytracelight_version=7&mytracelight_key=public&mytracelight_client=other`;

MyTraceLight.startSpan({ name: 'test_span' }, async () => {
  await fetch(mytracelightUrl).then(res => res.text());
  const response = await fetch(`${process.env.SERVER_URL}/api/v0`);

  await response.text();
});
