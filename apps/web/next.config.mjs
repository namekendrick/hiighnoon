/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  images: {
    // piicasso's paintings, which live in Vercel Blob's public storage.
    remotePatterns: [new URL("https://*.public.blob.vercel-storage.com/**")],
  },
  outputFileTracingIncludes: {
    "/": ["../../packages/database/generated/client/**/*"],
  },
};

export default nextConfig;
