/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() { return [{ source: "/qunkong", destination: "/qunkong.html" }] },
};

export default nextConfig;