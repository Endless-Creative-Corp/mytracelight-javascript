import * as MyTraceLight from '@mytracelight/sveltekit';

export const handleError = MyTraceLight.handleErrorWithMyTraceLight();

export const handle = MyTraceLight.mytracelightHandle();
