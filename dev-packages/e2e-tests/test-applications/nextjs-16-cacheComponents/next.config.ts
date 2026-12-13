import { withMyTraceLightConfig } from '@mytracelight/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
};

export default withMyTraceLightConfig(nextConfig, {
  silent: true,
});
