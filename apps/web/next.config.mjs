/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    "/": ["../../packages/database/generated/client/**/*"],
  },
};

export default nextConfig;
