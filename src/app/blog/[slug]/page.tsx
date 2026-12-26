import type { Metadata } from "next";
import { ContentDetail } from "@/components/public-content-pages";
import { getPublishedEntry } from "@/lib/public-content";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await getPublishedEntry("BLOG", (await params).slug);
  if (!entry) return {};
  const url = `${siteUrl}/blog/${entry.slug}`;
  return { title: entry.seoTitle || entry.title, description: entry.seoDescription || entry.body.slice(0, 160), alternates: { canonical: url }, openGraph: { type: "article", url, title: entry.title, description: entry.seoDescription || entry.body.slice(0, 160) } };
}

export default async function BlogArticle({ params }: Props) {
  return <ContentDetail kind="BLOG" slug={(await params).slug} />;
}
