/** Hosts listed in next.config.mjs → images.remotePatterns. Others load unoptimized. */
const OPTIMIZED_HOSTS = ["images.unsplash.com", "idgdcwxitaglatzbfdll.supabase.co"];

export function canOptimize(src: string) {
  if (src.startsWith("/")) return true;
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

/** Unsplash photo URL, cropped to an aspect ratio at a generous source size; Next.js resizes it down per device. */
export const unsplash = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;

// Plain URI-encoded SVG (no Node Buffer), so this module also works in client components
const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Tiny emerald placeholder shown while a photo loads (no layout shift, no alt-text flash). */
export const BLUR = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="10"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d5c52"/><stop offset="1" stop-color="#0a2c27"/></linearGradient></defs><rect width="8" height="10" fill="url(#g)"/></svg>`
);

export const BLUR_LIGHT = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#e4dccb"/></svg>`
);
