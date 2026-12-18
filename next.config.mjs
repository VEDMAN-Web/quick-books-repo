/** @type {import('next').NextConfig} */
const nextConfig = {
  // Deploys build into a separate folder first, so the live site keeps working during the build.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
