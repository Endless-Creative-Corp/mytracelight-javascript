const MyTraceLight = require('@mytracelight/aws-serverless');

exports.handler = async event => {
  if (event.tag) {
    MyTraceLight.setTag('invocation_tag', event.tag);
  }

  MyTraceLight.captureException(new Error(event.errorMessage));
};
