import type { MetadataRoute } from "next";
import { publicDb } from "@/lib/public-db";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data: categories } = await publicDb()
    .from("categories")
    .select("slug")
    .eq("is_system", true)
    .order("sort_order");
  return [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    ...(categories ?? []).map((c) => ({
      url: `${SITE_URL}/a/${c.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/quiet`, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/rules`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/login`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
