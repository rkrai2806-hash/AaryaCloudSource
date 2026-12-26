import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getService, services } from "@/lib/services";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = getService((await params).slug);
  if (!service) return {};
  const url = `${siteUrl}/services/${service.slug}`;
  return {
    title: `${service.title} | AaryaCloud`,
    description: service.description,
    alternates: { canonical: url },
    openGraph: { type: "website", title: service.title, description: service.description, url },
  };
}

function List({ items }: { items: string[] }) {
  return <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-600">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export default async function ServicePage({ params }: Props) {
  const service = getService((await params).slug);
  if (!service) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Services", item: `${siteUrl}/services` },
      { "@type": "ListItem", position: 3, name: service.title, item: `${siteUrl}/services/${service.slug}` },
    ],
  };
  const contactUrl = `/?service=${encodeURIComponent(service.slug)}#contact`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <nav aria-label="Breadcrumb" className="text-sm text-cyan-300">
            <Link href="/">Home</Link> / <Link href="/services">Services</Link> / <span aria-current="page">{service.title}</span>
          </nav>
          <p className="mt-12 text-xs font-semibold uppercase tracking-widest text-cyan-300">Enterprise technology services</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl">{service.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">{service.description}</p>
          <div className="flex flex-wrap gap-3 pb-12 pt-8">
            <Link href={contactUrl} className="rounded bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">Request consultation</Link>
            <Link href={contactUrl} className="rounded border border-slate-400 px-5 py-3 text-sm font-semibold">Request quotation</Link>
            <Link href="/#ask" className="rounded border border-slate-400 px-5 py-3 text-sm font-semibold">Talk to Aarya AI</Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-12 px-6 py-14">
        <div className="grid gap-8 md:grid-cols-2">
          <section><h2 className="text-2xl font-bold">Customer challenges</h2><List items={service.challenges} /></section>
          <section><h2 className="text-2xl font-bold">Proposed solutions and capabilities</h2><List items={service.capabilities} /></section>
          <section><h2 className="text-2xl font-bold">Potential business benefits</h2><List items={service.outcomes} /></section>
          <section><h2 className="text-2xl font-bold">Relevant use cases</h2><List items={service.useCases} /></section>
        </div>
        <section>
          <h2 className="text-2xl font-bold">Delivery approach</h2>
          <p className="mt-4 max-w-3xl leading-7 text-slate-600">We start by understanding your requirements and existing environment, then agree on a proposed scope, delivery approach and quotation. Implementation and ongoing support depend on the agreed engagement.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          {service.faq.map((faq) => <div key={faq.question} className="mt-5"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 max-w-3xl leading-7 text-slate-600">{faq.answer}</p></div>)}
        </section>
        <section className="rounded bg-blue-950 p-8 text-white">
          <h2 className="text-2xl font-bold">Discuss your requirements</h2>
          <p className="mt-3 text-slate-200">Tell us about your goals and the systems or teams involved.</p>
          <Link href={contactUrl} className="mt-5 inline-block rounded bg-white px-5 py-3 text-sm font-semibold text-blue-950">Contact AaryaCloud</Link>
        </section>
        <Link href="/services" className="inline-block text-sm font-semibold text-blue-700">← All technology services</Link>
      </div>
    </main>
  );
}
