import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Verification pages also send noindex, so crawlers must be able to reach them to see it.
      disallow: ["/admin", "/api/", "/en/dashboard", "/bn/dashboard", "/en/learn", "/bn/learn", "/en/exam", "/bn/exam", "/en/checkout", "/bn/checkout", "/en/ticket", "/bn/ticket"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
