import type { Metadata } from "next";
import Link from "next/link";
import { services } from "@/lib/services";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Enterprise technology services | AaryaCloud",
  description: "Explore AaryaCloud's enterprise IT, software, AI, security and technology staffing services.",
  alternates: { canonical: `${siteUrl}/services` },
};

export default function ServicesPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <Link href="/" className="text-sm font-semibold text-cyan-300">AaryaCloud · Home</Link>
          <p className="mt-12 text-xs font-semibold uppercase tracking-widest text-cyan-300">Enterprise technology</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Technology services</h1>
          <p className="mt-5 max-w-2xl pb-12 text-lg leading-8 text-slate-300">Explore solutions across infrastructure, security, software, data, communications and technology talent.</p>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-5 px-6 py-14 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <Link key={service.slug} href={`/services/${service.slug}`} className="rounded border border-slate-200 bg-white p-6 shadow-sm hover:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600">
            <h2 className="text-lg font-bold text-slate-950">{service.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">{service.description}</p>
            <span className="mt-5 inline-block text-sm font-semibold text-blue-700">Explore service →</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
