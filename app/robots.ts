import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private pages need a login, so crawlers have nothing to read there.
      disallow: ["/new", "/chats", "/me", "/notifications", "/onboarding", "/u/", "/quiet/match/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
