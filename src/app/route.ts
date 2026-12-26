import { readFile } from "node:fs/promises";
import path from "node:path";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const html = await readFile(
    path.join(process.cwd(), "public", "landing.html"),
    "utf8",
  );

  const organization = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AaryaCloud Pvt. Ltd.",
    url: siteUrl,
  }).replace(/</g, "\\u003c");
  const metadata = `<link rel="canonical" href="${siteUrl}/"><meta property="og:type" content="website"><meta property="og:title" content="AaryaCloud — Technology. Intelligence. People."><meta property="og:description" content="Explore AaryaCloud's IT services, intelligent software and technology talent network."><meta property="og:url" content="${siteUrl}/"><script type="application/ld+json">${organization}</script>`;

  return new Response(html.replace("</head>", `${metadata}</head>`), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
