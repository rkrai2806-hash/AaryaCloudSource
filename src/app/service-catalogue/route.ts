import { services } from "@/lib/services";

export function GET() {
  return Response.json({
    services: services.map(({ slug, title, description, capabilities, faq }) => ({ slug, title, description, capabilities, faq })),
  }, { headers: { "Cache-Control": "public, max-age=300" } });
}
