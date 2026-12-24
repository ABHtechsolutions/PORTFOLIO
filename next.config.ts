import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const isDev = process.env.NODE_ENV !== "production";

// 'unsafe-inline' for scripts is required by Next's inline bootstrap without nonces; tighten with
// nonce-based CSP in the hardening phase. Executable previews will run in a separate sandboxed origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHost}`,
  `media-src 'self' blob: ${supabaseHost}`,
  `connect-src 'self' ${supabaseHost} ${supabaseHost.replace("https", "wss")}${isDev ? " ws:" : ""}`,
  "font-src 'self' data:",
  "frame-src 'self' https://www.google.com https://www.openstreetmap.org", // map on the contact page
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
  async redirects() { return [{ source: "/city", destination: "/", permanent: false }]; }, // the city is gone; old links open the home page
  async headers() {
    return [{ source: "/characters/:file*.webp", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }, {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};
export default nextConfig;
