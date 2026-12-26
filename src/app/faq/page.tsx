import type { Metadata } from "next";
import { ContentList } from "@/components/public-content-pages";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Frequently asked questions | AaryaCloud",
  description: "Find answers to frequently asked questions about AaryaCloud.",
  alternates: { canonical: `${siteUrl}/faq` },
};

export default function FaqPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  return <ContentList kind="FAQ" searchParams={searchParams} />;
}
