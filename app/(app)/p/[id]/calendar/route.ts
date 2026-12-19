import { NextResponse } from "next/server";
import { getViewer } from "@/lib/me";
import { planIcs } from "@/lib/ics";
import { SITE_URL } from "@/lib/site";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A calendar file for a plan you host or joined. */
export async function GET(_req: Request, ctx: RouteContext<"/p/[id]/calendar">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new NextResponse("Not found", { status: 404 });
  const { supabase, userId } = await getViewer();
  if (!userId) return new NextResponse("Log in first", { status: 401 });
  const { data } = await supabase.rpc("get_post", { p_id: id });
  const post = data?.[0];
  const allowed = post && (post.host_id === userId || post.i_joined);
  if (!post || !allowed || post.is_over || post.time_kind === "flexible") {
    return new NextResponse("Not found", { status: 404 });
  }
  const location =
    post.mode === "online" ? (post.game_name ? `Online · ${post.game_name}` : "Online") : (post.area_name ?? "In person");
  const body = planIcs({
    id: post.id,
    title: post.title,
    startsAt: post.starts_at,
    endsAt: post.ends_at,
    location,
    url: `${SITE_URL}/p/${post.id}`,
    remind: new Date(post.starts_at).getTime() - Date.now() > 60 * 60 * 1000,
  });
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="join-me-plan.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
