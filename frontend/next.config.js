/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  serverExternalPackages: ['puppeteer', 'playwright', 'cheerio'],
  experimental: {
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push({
        'utf-8-validate': 'commonjs utf-8-validate',
        'bufferutil': 'commonjs bufferutil',
      });
    }
    return config;
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/orders/:path*',
        destination: 'http://localhost:5000/api/orders/:path*',
      },
      {
        source: '/api/users/:path*',
        destination: 'http://localhost:5000/api/users/:path*',
      },
      {
        source: '/api/products/:path*',
        destination: 'http://localhost:5000/api/products/:path*',
      },
      {
        source: '/api/carts/:path*',
        destination: 'http://localhost:5000/api/carts/:path*',
      },
      {
        source: '/api/support/:path*',
        destination: 'http://localhost:5000/api/support/:path*',
      },
      {
        source: '/api/payment/:path*',
        destination: 'http://localhost:5000/api/payment/:path*',
      },
      {
        source: '/api/bank/:path*',
        destination: 'http://localhost:5000/api/bank/:path*',
      },
    ];
  },
  env: {
    CRAWL_DELAY: process.env.CRAWL_DELAY || '1000',
    MAX_CONCURRENT_CRAWLS: process.env.MAX_CONCURRENT_CRAWLS || '3',
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.haitrieu.com', pathname: '/**' },
      { protocol: 'https', hostname: 'api.qrserver.com', pathname: '/**' },
      { protocol: 'https', hostname: 'via.placeholder.com', pathname: '/**' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/**' }, // Google Avatar
      { protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '/**' }, // GitHub Avatar
      { protocol: 'https', hostname: 'www.svgrepo.com', pathname: '/**' }, // Review Icons
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
      { protocol: 'http', hostname: 'localhost', port: '5000', pathname: '/**' }, // Local Backend Uploads
      { protocol: 'http', hostname: '127.0.0.1', port: '5000', pathname: '/**' }, // Local Backend IP
    ],
  },
};

module.exports = nextConfig;
