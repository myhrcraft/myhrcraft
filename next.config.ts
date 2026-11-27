import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // A first policy that breaks nothing: no plugins, no <base> hijack, no framing by other sites.
  // A full script policy with nonces is part of the Block 12 security review.
  { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'self'" },
];

const config: NextConfig = {
  // Standalone output keeps the Docker image small on a server. Vercel builds its own output and ignores it.
  output: process.env.VERCEL ? undefined : "standalone",
  poweredByHeader: false,
  agentRules: false,
  // Always render metadata in <head>. Next.js otherwise streams it into <body> for browsers, and only
  // some crawlers get the head version. Link previews and search results depend on these tags.
  htmlLimitedBots: /.*/,
  // Learner uploads must never reach the production image. Keep these patterns narrow: broad ones like
  // "./src/**" also match inside node_modules and break packages at runtime.
  outputFileTracingExcludes: {
    "*": ["./uploads/**", "./.localdb/**", "./test-results/**", "./*.docx"],
  },
  serverExternalPackages: ["pg", "@prisma/adapter-pg", "nodemailer", "pdf-lib", "qrcode", "sanitize-html"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "**.amazonaws.com" },
      { protocol: "https", hostname: "**.cloudfront.net" },
    ],
  },
  experimental: {
    // Task, assignment and client-document uploads go through server actions.
    serverActions: { bodySizeLimit: "12mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
