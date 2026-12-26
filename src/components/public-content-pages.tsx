import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedContent, getPublishedEntry, type PublicContent } from "@/lib/public-content";
import { siteUrl } from "@/lib/site";

type SearchParams = { q?: string; page?: string };

export async function ContentList({ kind, searchParams }: { kind: PublicContent["kind"]; searchParams: Promise<SearchParams> }) {
  const search = await searchParams;
  const page = search.page ? Number(search.page) : 1;
  if (!Number.isInteger(page) || page < 1 || (search.q && search.q.length > 100)) notFound();
  const q = search.q?.trim() || "";
  const { entries, total, pageSize } = await getPublishedContent(kind, page, q);
  const base = kind === "BLOG" ? "/blog" : "/faq";
  const title = kind === "BLOG" ? "Insights" : "Frequently asked questions";
  const pageLink = (n: number) => `${base}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Link href="/" className="text-sm font-semibold text-cyan-300">AaryaCloud · Home</Link>
          <h1 className="mt-10 text-4xl font-bold">{title}</h1>
          <p className="mt-4 max-w-2xl pb-6 text-slate-300">Explore information reviewed and published by AaryaCloud.</p>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <form action={base} className="flex flex-wrap gap-2">
          <label htmlFor="content-search" className="sr-only">Search {title}</label>
          <input id="content-search" name="q" defaultValue={q} maxLength={100} className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-3 py-2" placeholder="Search" />
          <button type="submit" className="rounded bg-blue-700 px-5 py-2 font-semibold text-white">Search</button>
        </form>
        {entries.length === 0 ? <p className="mt-8 text-slate-600">No published items found.</p> : (
          <ul className="mt-8 space-y-4">
            {entries.map((entry) => (
              <li key={entry.slug} className="rounded border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-bold"><Link className="hover:text-blue-700" href={`${base}/${entry.slug}`}>{entry.title}</Link></h2>
                {entry.category && <p className="mt-2 text-sm text-slate-500">{entry.category}</p>}
                <p className="mt-3 text-slate-600">{entry.seoDescription || entry.body.slice(0, 180)}</p>
              </li>
            ))}
          </ul>
        )}
        <nav aria-label="Pagination" className="mt-8 flex gap-4 text-sm font-semibold text-blue-700">
          {page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
          {page * pageSize < total && <Link href={pageLink(page + 1)}>Next</Link>}
        </nav>
      </div>
    </main>
  );
}

export async function ContentDetail({ kind, slug }: { kind: PublicContent["kind"]; slug: string }) {
  const entry = await getPublishedEntry(kind, slug);
  if (!entry) notFound();
  const base = kind === "BLOG" ? "/blog" : "/faq";
  const url = `${siteUrl}${base}/${entry.slug}`;
  const structured = kind === "BLOG" ? {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: entry.title,
    description: entry.seoDescription || entry.body.slice(0, 160),
    datePublished: entry.publishedAt,
    mainEntityOfPage: url,
    ...(entry.authorName ? { author: { "@type": "Person", name: entry.authorName } } : {}),
  } : {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [{ "@type": "Question", name: entry.title, acceptedAnswer: { "@type": "Answer", text: entry.body } }],
  };
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-4xl px-6 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-cyan-300"><Link href="/">Home</Link> / <Link href={base}>{kind === "BLOG" ? "Insights" : "FAQ"}</Link></nav>
          <h1 className="mt-10 text-4xl font-bold tracking-tight">{entry.title}</h1>
          <p className="mt-4 pb-6 text-sm text-slate-300">{entry.authorName ? `${entry.authorName} · ` : ""}{new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(entry.publishedAt))}</p>
        </div>
      </header>
      <article className="mx-auto max-w-4xl px-6 py-12">
        {entry.featuredImageUrl && <Image src={entry.featuredImageUrl} alt="" width={1000} height={560} unoptimized className="mb-8 h-auto w-full rounded" />}
        <div className="whitespace-pre-wrap break-words leading-8 text-slate-700">{entry.body}</div>
        {entry.authorName && entry.authorBio && <section className="mt-10 border-t border-slate-200 pt-6"><h2 className="font-bold">About {entry.authorName}</h2><p className="mt-2 whitespace-pre-wrap text-slate-600">{entry.authorBio}</p></section>}
        {entry.tags.length > 0 && <p className="mt-6 text-sm text-slate-500">Topics: {entry.tags.join(", ")}</p>}
        <div className="mt-10 flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
          {entry.serviceSlug && <Link href={`/services/${entry.serviceSlug}`}>Related service →</Link>}
          <Link href="/#products">Products →</Link>
          <Link href="/#contact">Contact AaryaCloud →</Link>
        </div>
      </article>
    </main>
  );
}
