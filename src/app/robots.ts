import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const staging = new URL(siteUrl).hostname === "staging.aaryacloud.com";
  return {
    rules: { userAgent: "*", allow: staging ? undefined : "/", disallow: staging ? "/" : ["/admin", "/portal", "/profile", "/api/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
