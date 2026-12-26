export type PublicContent = {
  kind: "BLOG" | "FAQ";
  slug: string;
  title: string;
  body: string;
  publishedAt: string;
  authorName: string | null;
  authorBio: string | null;
  category: string | null;
  tags: string[];
  featuredImageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  serviceSlug: string | null;
};

const api = (process.env.INTERNAL_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "");

export async function getPublishedContent(kind: PublicContent["kind"], page = 1, q = "", pageSize = 20) {
  const search = new URLSearchParams({ kind, page: String(page), pageSize: String(pageSize) });
  if (q) search.set("q", q);
  const response = await fetch(`${api}/content?${search}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Content API returned HTTP ${response.status}`);
  const body: { data: { entries: PublicContent[]; total: number; pageSize: number } } = await response.json();
  return body.data;
}

export async function getPublishedEntry(kind: PublicContent["kind"], slug: string) {
  const response = await fetch(`${api}/content/${kind}/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Content API returned HTTP ${response.status}`);
  const body: { data: { entry: PublicContent } } = await response.json();
  return body.data.entry;
}
