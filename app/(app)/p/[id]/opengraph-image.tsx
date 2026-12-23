import { ogCard, OG_SIZE } from "@/lib/og";
import { publicDb } from "@/lib/public-db";
import { DEFAULT_TIME_ZONE, fullDateTime, zoneName } from "@/lib/time";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "A plan on Join Me";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Preview picture for a shared plan link. Never shows who posted it. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = UUID.test(id) ? await publicDb().rpc("get_post", { p_id: id }) : { data: null };
  const post = data?.[0];
  if (!post) return ogCard({ kicker: "Join Me", title: "Find people to do things with", line: "Deep talk, tea, walks, games and more" });
  const where = post.mode === "online" ? (post.game_name ? `Online · ${post.game_name}` : "Online") : (post.area_name ?? "In person");
  const when =
    post.time_kind === "flexible"
      ? "Time to agree in chat"
      : post.time_kind === "now"
        ? "Now"
        : `${fullDateTime(post.starts_at)} (${zoneName(DEFAULT_TIME_ZONE)} time)`;
  return ogCard({ kicker: post.category_name, title: post.title, line: `${when} · ${where}` });
}
