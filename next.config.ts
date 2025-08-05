
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY: process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY,
    NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY: process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY,
  },
};

export default nextConfig;
