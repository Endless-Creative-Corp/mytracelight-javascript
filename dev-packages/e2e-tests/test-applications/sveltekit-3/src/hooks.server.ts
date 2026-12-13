import * as MyTraceLight from '@mytracelight/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';

// not logging anything to console to avoid noise in the test output
export const handleError = MyTraceLight.handleErrorWithMyTraceLight(() => {});

export const handle = sequence(MyTraceLight.mytracelightHandle());
