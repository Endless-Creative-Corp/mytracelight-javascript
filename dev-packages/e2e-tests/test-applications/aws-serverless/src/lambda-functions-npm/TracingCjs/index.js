const http = require('http');
const MyTraceLight = require('@mytracelight/aws-serverless');

exports.handler = async () => {
  await new Promise(resolve => {
    const req = http.request(
      {
        host: 'example.com',
      },
      res => {
        res.on('data', d => {
          process.stdout.write(d);
        });

        res.on('end', () => {
          resolve();
        });
      },
    );
    req.end();
  });

  MyTraceLight.startSpan({ name: 'manual-span', op: 'manual' }, () => {});
};
