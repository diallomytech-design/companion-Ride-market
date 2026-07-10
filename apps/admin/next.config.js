/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@companion/shared'],
  reactStrictMode: false,
  compiler: {
    styledComponents: false,
    removeConsole: false,
  },
  experimental: {
    optimizePackageImports: ['@companion/shared'],
  },
  webpack: (config) => {
    config.externals.push('styled-jsx');
    return config;
  },
  // Security audit finding ADMIN-08: no security headers were configured at
  // all for a tool holding PII and payment data.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
