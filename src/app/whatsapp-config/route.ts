export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  const number = process.env.WHATSAPP_BUSINESS_NUMBER?.trim() ?? "";
  const valid = /^\+?[1-9]\d{7,14}$/.test(number);

  if (number && !valid) {
    console.warn("WHATSAPP_BUSINESS_NUMBER must be an international number with 8 to 15 digits.");
  }

  const message = "Hello AaryaCloud, I would like to discuss my IT requirements.";
  const url = valid
    ? `https://wa.me/${number.replace(/^\+/, "")}?${new URLSearchParams({ text: message })}`
    : null;

  return Response.json({ url }, { headers: { "Cache-Control": "no-store" } });
}
