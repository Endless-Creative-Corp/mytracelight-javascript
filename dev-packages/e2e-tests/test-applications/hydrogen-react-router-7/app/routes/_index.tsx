import { Link, useSearchParams } from 'react-router';
import * as MyTraceLight from '@mytracelight/react-router/cloudflare';

declare global {
  interface Window {
    capturedExceptionId?: string;
  }
}

export default function Index() {
  const [searchParams] = useSearchParams();

  if (searchParams.get('tag')) {
    MyTraceLight.setTags({
      mytracelight_test: searchParams.get('tag'),
    });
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
