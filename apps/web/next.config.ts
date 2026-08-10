import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@layso/core-auth', '@layso/core-ui'],
};

export default nextConfig;
