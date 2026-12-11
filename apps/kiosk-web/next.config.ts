import type { NextConfig } from "next";

/** `pnpm build:pages`: a static copy of the site for GitHub Pages (HTTPS, so the camera works). */
const pages = process.env.NEXT_PUBLIC_SITE === "pages";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No Next.js dev badge in the corner (it shows in "pnpm dev" only).
  devIndicators: false,
  ...(pages
    ? {
        output: "export" as const,
        trailingSlash: true,
        images: { unoptimized: true },
        // GitHub Pages project sites live under /<repo> (set by the workflow).
        ...(process.env.NEXT_PUBLIC_BASE_PATH ? { basePath: process.env.NEXT_PUBLIC_BASE_PATH } : {}),
      }
    : {}),
  // Camera access needs a secure context; these headers also keep the kiosk
  // from being framed by other origins. (Static hosting cannot send headers.)
  ...(pages ? {} : { headers }),
};

async function headers() {
  return [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Permissions-Policy",
          value: "camera=(self), microphone=(), geolocation=()",
        },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ];
}

export default nextConfig;
