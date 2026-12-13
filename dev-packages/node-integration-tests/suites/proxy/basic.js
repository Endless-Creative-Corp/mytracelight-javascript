const http = require('http');
const MyTraceLight = require('@mytracelight/node');
const { createProxy } = require('proxy');

const proxy = createProxy(http.createServer());
proxy.listen(0, () => {
  const proxyPort = proxy.address().port;

  MyTraceLight.init({
    dsn: process.env.MYTRACELIGHT_DSN,
    transportOptions: {
      proxy: `http://localhost:${proxyPort}`,
    },
  });

  MyTraceLight.captureMessage('Hello, via proxy!');
});
