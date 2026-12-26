const configuredUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://staging.aaryacloud.com");
if (
  configuredUrl.protocol !== "https:" ||
  configuredUrl.username ||
  configuredUrl.password ||
  configuredUrl.pathname !== "/" ||
  configuredUrl.search ||
  configuredUrl.hash
) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin without credentials, path, query or fragment.");
}

export const siteUrl = configuredUrl.origin;
