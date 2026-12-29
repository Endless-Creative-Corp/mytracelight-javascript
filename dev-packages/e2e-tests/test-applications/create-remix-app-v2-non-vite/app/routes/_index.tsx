import { Link, useSearchParams } from '@remix-run/react';
import * as MyTraceLight from '@mytracelight/remix';

export default function Index() {
  const [searchParams] = useSearchParams();

  if (searchParams.get('tag')) {
    MyTraceLight.setTag('mytracelight_test', searchParams.get('tag'));
  }

  return (
    <div>
      <input
        type="button"
        value="Capture Exception"
        id="exception-button"
        onClick={() => {
          const eventId = MyTraceLight.captureException(new Error('I am an error!'));
          window.capturedExceptionId = eventId;
        }}
      />
      <Link to="/user/5" id="navigation">
        navigate
      </Link>
    </div>
  );
}
