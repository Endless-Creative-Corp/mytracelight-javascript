import * as MyTraceLight from '@mytracelight/sveltekit';

export const load = async ({ url }) => {
  if (!url.search) {
    MyTraceLight.captureException(new Error('No search query provided'));
    return {
      error: 'No search query provided',
    };
  }
  return {
    message: 'hi',
  };
};
