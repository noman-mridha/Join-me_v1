import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

const PUBLIC_PATHS = ["/login"];
// Pages that need a login. Every other page is open to visitors, and an
// unknown address shows the 404 page instead of the login page.
const PRIVATE_PREFIXES = ["/admin", "/new", "/chats", "/me", "/notifications", "/onboarding", "/u", "/quiet/match"];

function isPrivate(path: string): boolean {
  return PRIVATE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

/**
 * Runs before every page: refreshes the session cookie, then
 * signed out on a private page -> /login, signed in but no profile yet -> /onboarding.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Verifies the token; do not put code between createServerClient and this call.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.includes(path);

  const redirectTo = (to: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!userId) {
    if (!isPrivate(path)) return response;
    const login = redirectTo("/login");
    const url = new URL(login.headers.get("location")!);
    url.searchParams.set("next", path);
    login.headers.set("location", url.toString());
    return login;
  }
  if (isPublic) return redirectTo("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", userId)
    .maybeSingle();
  const onboarded = Boolean(profile?.onboarded_at);

  if (!onboarded && path !== "/onboarding") return redirectTo("/onboarding");
  if (onboarded && path === "/onboarding") return redirectTo("/");
  return response;
}
