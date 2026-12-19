/** The site's public address, used in robots.txt and the sitemap. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://join-me-v1-ijhf.vercel.app")
).replace(/\/$/, "");
