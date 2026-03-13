/** @type {import('next').NextConfig} */
const nextConfig = {
  // NOTE: Static export enabled for Firebase Hosting.
//  output: 'export',

  // Match Firebase Hosting trailingSlash: false
  trailingSlash: false,

  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },

  // Security: Disable x-powered-by header to reduce fingerprinting
  poweredByHeader: false,

  // NOTE: headers() and middleware do NOT work with output: 'export'
  // Headers are handled by firebase.json instead (already configured there)
  // productionBrowserSourceMaps false for security
  productionBrowserSourceMaps: false,
}

module.exports = nextConfig
