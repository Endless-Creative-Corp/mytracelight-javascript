import { withMyTraceLightConfig } from '@mytracelight/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {};

export default withMyTraceLightConfig(nextConfig, {
  silent: true,
});
