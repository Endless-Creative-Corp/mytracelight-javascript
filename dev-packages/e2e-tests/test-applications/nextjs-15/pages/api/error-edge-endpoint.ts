import * as MyTraceLight from '@mytracelight/nextjs';

export const config = { runtime: 'edge' };

export default () => {
  MyTraceLight.setTag('my-isolated-tag', true);
  throw new Error('Edge Route Error');
};
