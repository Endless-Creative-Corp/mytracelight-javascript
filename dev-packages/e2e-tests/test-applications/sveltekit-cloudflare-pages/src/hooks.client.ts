import { env } from '$env/dynamic/public';
import * as MyTraceLight from '@mytracelight/sveltekit';

MyTraceLight.init({
  dsn: env.PUBLIC_E2E_TEST_DSN,
});

export const handleError = MyTraceLight.handleErrorWithMyTraceLight();
