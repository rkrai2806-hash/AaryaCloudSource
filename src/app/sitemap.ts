import type { MetadataRoute } from "next";
import { services } from "@/lib/services";
import { divisions } from "@/lib/divisions";
import { getPublishedContent, type PublicContent } from "@/lib/public-content";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: MetadataRoute.Sitemap = [
    { url: siteUrl },
    { url: `${siteUrl}/services` },
    { url: `${siteUrl}/blog` },
    { url: `${siteUrl}/faq` },
    ...services.map(({ slug }) => ({ url: `${siteUrl}/services/${slug}` })),
    ...divisions.map(({ slug }) => ({ url: `${siteUrl}/divisions/${slug}` })),
  ];
  for (const kind of ["BLOG", "FAQ"] as const satisfies readonly PublicContent["kind"][]) {
    let page = 1;
    let total = 0;
    do {
      const result = await getPublishedContent(kind, page, "", 100);
      total = result.total;
      urls.push(...result.entries.map(({ slug }) => ({ url: `${siteUrl}/${kind === "BLOG" ? "blog" : "faq"}/${slug}` })));
      if (urls.length > 50000) throw new Error("Sitemap exceeds 50,000 URLs; split it into multiple sitemaps.");
      page += 1;
    } while ((page - 1) * 100 < total);
  }
  return urls;
}
