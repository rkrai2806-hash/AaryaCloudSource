import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { divisions, getDivision } from "@/lib/divisions";
import { services } from "@/lib/services";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return divisions.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const division = getDivision((await params).slug);
  if (!division) return {};
  const url = `${siteUrl}/divisions/${division.slug}`;
  return {
    title: `${division.title} | AaryaCloud`,
    description: division.description,
    alternates: { canonical: url },
    openGraph: { type: "website", title: division.title, description: division.description, url },
  };
}

export default async function DivisionPage({ params }: Props) {
  const division = getDivision((await params).slug);
  if (!division) notFound();
  const related = services.filter((service) => division.services.some((slug) => slug === service.slug));
  const contactUrl = division.slug === "talent" ? "/?service=staffing#contact" : "/#contact";
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <Link href="/" className="text-sm font-semibold text-cyan-300">AaryaCloud · Home</Link>
          <p className="mt-12 text-xs font-semibold uppercase tracking-widest text-cyan-300">Our divisions</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl">{division.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">{division.description}</p>
          <div className="flex flex-wrap gap-3 pb-12 pt-8">
            <Link href={contactUrl} className="rounded bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">Discuss your requirements</Link>
            {division.slug === "talent" && <Link href="/#talent" className="rounded border border-slate-400 px-5 py-3 text-sm font-semibold">Register as a professional</Link>}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-12 px-6 py-14">
        <section>
          <h2 className="text-2xl font-bold">What we can explore together</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-600">{division.outcomes.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
        {division.slug === "software" && (
          <section>
            <h2 className="text-2xl font-bold">Products and innovation</h2>
            <p className="mt-4 max-w-3xl leading-7 text-slate-600">Aarya RealtyOS is a real estate business management product in development. AI assistants, workflow automation, intelligent IT operations and industry-specific applications are future areas of exploration, not available products.</p>
            <Link href="/#product-realtyos" className="mt-3 inline-block font-semibold text-blue-700">Explore Aarya RealtyOS →</Link>
          </section>
        )}
        <section>
          <h2 className="text-2xl font-bold">Related services</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {related.map((service) => (
              <Link key={service.slug} href={`/services/${service.slug}`} className="rounded border border-slate-200 bg-white p-5 hover:border-blue-600">
                <h3 className="font-bold text-slate-950">{service.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">Explore service →</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
