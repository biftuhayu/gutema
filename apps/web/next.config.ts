import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default (phase: string): NextConfig => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  devIndicators: false,
  transpilePackages: ['@app/types'],
  experimental: {
    serverActions: {
      bodySizeLimit: '6mb',
    },
  },
});
