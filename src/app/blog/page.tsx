import type { Metadata } from "next";
import { ContentList } from "@/components/public-content-pages";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Insights | AaryaCloud",
  description: "Technology insights from AaryaCloud.",
  alternates: { canonical: `${siteUrl}/blog` },
};

export default function BlogPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  return <ContentList kind="BLOG" searchParams={searchParams} />;
}
