import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@akdm/ui', '@akdm/shared-types'],
};

export default nextConfig;
