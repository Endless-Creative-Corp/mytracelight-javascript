const { withMyTraceLightConfig } = require('@mytracelight/nextjs/config');
const createNextIntlPlugin = require('next-intl/plugin');

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = withMyTraceLightConfig(withNextIntl(nextConfig), {
  silent: true,
});
