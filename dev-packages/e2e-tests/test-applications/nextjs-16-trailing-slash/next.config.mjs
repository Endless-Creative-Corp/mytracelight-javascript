// Deliberately `.mjs`: Next loads it through Node's own ESM loader rather than compiling it, which is the only
// config format that exercises `@mytracelight/nextjs/config` as a plain-Node ESM consumer.
import { withMyTraceLightConfig } from '@mytracelight/nextjs/config';

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
};

export default withMyTraceLightConfig(nextConfig, {
  silent: true,
});
