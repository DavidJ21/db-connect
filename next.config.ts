import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy.
// Dev needs 'unsafe-eval' (Turbopack) and ws: (HMR); production does not.
// connect-src allows Clerk, Shopify, Meta Graph API, and Eventbrite API.
const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://*.clerk.com https://clerk.com https://*.clerk.accounts.dev https://challenges.cloudflare.com`,
  `style-src 'self' 'unsafe-inline' https://*.clerk.com https://*.clerk.accounts.dev`,
  `img-src 'self' data: blob: https://*.clerk.com https://img.clerk.com https://*.clerk.accounts.dev`,
  `font-src 'self' data: https://*.clerk.com https://*.clerk.accounts.dev`,
  [
    `connect-src 'self'`,
    isDev ? "ws:" : "",
    "https://*.clerk.accounts.dev",
    "https://*.clerk.com",
    "https://clerk.com",
    "https://challenges.cloudflare.com",
    "https://*.myshopify.com",
    "https://graph.facebook.com",
    "https://www.facebook.com",
    "https://www.eventbriteapi.com",
    "https://api.eventbrite.com",
    "https://www.eventbrite.com",
  ]
    .filter(Boolean)
    .join(" "),
  `frame-src https://*.clerk.com https://clerk.com https://*.clerk.accounts.dev https://challenges.cloudflare.com`,
  `worker-src blob:`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
  `upgrade-insecure-requests`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
