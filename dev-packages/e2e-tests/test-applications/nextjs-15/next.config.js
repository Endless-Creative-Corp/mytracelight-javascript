const { withMyTraceLightConfig } = require('@mytracelight/nextjs/config');

// Simulate Vercel environment for cron monitoring tests
process.env.VERCEL = '1';

/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = withMyTraceLightConfig(nextConfig, {
  silent: true,
  release: {
    name: 'foobar123',
    inject: !process.env.E2E_RELEASE_NOT_INJECTED,
  },
  _experimental: {
    vercelCronsMonitoring: true,
  },
});
