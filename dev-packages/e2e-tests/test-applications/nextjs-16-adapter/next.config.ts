import { withMyTraceLightConfig } from '@mytracelight/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  adapterPath: require.resolve('./adapter.mjs'),
};

export default withMyTraceLightConfig(nextConfig, {
  silent: true,
  tunnelRoute: true,
});
