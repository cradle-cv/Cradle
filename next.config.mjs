/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return ['/qunkong','/qunkong.html'].map(source => ({
      source,
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        { key: 'Cache-Control', value: 'private, no-store' },
      ],
    }))
  },
  async rewrites() { return [{ source: "/qunkong", destination: "/qunkong.html" }] },
};

export default nextConfig;