/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Lets a local production test build live beside a running dev server (Vercel uses the default .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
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
