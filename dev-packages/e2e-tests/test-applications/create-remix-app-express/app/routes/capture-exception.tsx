import * as MyTraceLight from '@mytracelight/remix';

export default function CaptureException() {
  MyTraceLight.captureException(new Error('MyTraceLight Manually Captured Error'));

  return <div />;
}
