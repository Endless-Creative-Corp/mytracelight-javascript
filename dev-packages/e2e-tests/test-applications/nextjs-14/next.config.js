const { withMyTraceLightConfig } = require('@mytracelight/nextjs/config');

/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = withMyTraceLightConfig(nextConfig, {
  debug: true,
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
});
