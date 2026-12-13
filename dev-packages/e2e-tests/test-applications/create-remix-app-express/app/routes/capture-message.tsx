import * as MyTraceLight from '@mytracelight/remix';

export default function CaptureMessage() {
  MyTraceLight.captureMessage('MyTraceLight Manually Captured Message');

  return <div />;
}
