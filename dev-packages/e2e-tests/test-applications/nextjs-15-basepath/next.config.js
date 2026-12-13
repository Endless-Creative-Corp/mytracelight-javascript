const { withMyTraceLightConfig } = require('@mytracelight/nextjs/config');

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/my-app',
};

module.exports = withMyTraceLightConfig(nextConfig, {
  silent: true,
});
