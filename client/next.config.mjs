/** @type {import('next').NextConfig} */
const publicAppUrl = process.env.NEXT_PUBLIC_APP_URL;
let publicHost = null;
if (publicAppUrl) {
  try {
    publicHost = new URL(publicAppUrl).host;
  } catch (e) {}
}

const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: '/dem',
        destination: '/demo',
        permanent: false,
      },
      {
        source: '/pos',
        destination: '/demo',
        permanent: false,
      },
      {
        source: '/dashboard',
        destination: '/demo',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
