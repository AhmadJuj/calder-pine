/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Lets a local production test build live beside a running dev server (Vercel uses the default .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    // Import only the drei/three pieces actually used, for a smaller 3D chunk
    optimizePackageImports: ["@react-three/drei", "three"],
  },
  async headers() {
    return [
      // Background art: kept for a week. Give a changed picture a new file name so everyone sees it at once
      { source: "/emerald-marble-:shape.webp", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      { source: "/belt-poster.webp", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      // Basic security headers for every page
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  images: {
    // Serve AVIF where supported, WebP otherwise; resized per device
    formats: ["image/avif", "image/webp"],
    qualities: [72, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30, // keep optimized images for 30 days
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "idgdcwxitaglatzbfdll.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
};

export default nextConfig;
