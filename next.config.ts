import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['mongoose', 'mongodb-memory-server', 'socket.io'],
  outputFileTracingExcludes: {
    '*': [
      'node_modules/mongodb-memory-server/**/*',
      'node_modules/.cache/**/*',
      'data/**/*',
    ],
  },
};

export default nextConfig;
