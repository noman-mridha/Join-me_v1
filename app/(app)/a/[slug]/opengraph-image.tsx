import { ogCard, OG_SIZE } from "@/lib/og";
import { publicDb } from "@/lib/public-db";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "An activity on Join Me";

/** Preview picture for a shared activity page link. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: cat } = /^[a-z0-9-]{2,40}$/.test(slug)
    ? await publicDb().from("categories").select("name, quiet_phrase").eq("slug", slug).eq("is_system", true).maybeSingle()
    : { data: null };
  if (!cat) return ogCard({ kicker: "Join Me", title: "Find people to do things with", line: "Deep talk, tea, walks, games and more" });
  return ogCard({ kicker: cat.name, title: `Find people to ${cat.quiet_phrase}`, line: "In person or online, now or any time" });
}
