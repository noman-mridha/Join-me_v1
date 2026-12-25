import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setBan, setReportStatus } from "@/lib/actions/admin";
import { getMe } from "@/lib/me";
import { friendlyTime } from "@/lib/time";
import { ListSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Reports · Join Me", robots: { index: false } };

type Report = {
  id: number;
  reason: string;
  details: string | null;
  status: "open" | "reviewed" | "actioned";
  created_at: string;
  reporter_id: string;
  reporter_name: string | null;
  reported_user_id: string | null;
  reported_name: string | null;
  reported_banned: boolean;
  post_id: string | null;
  post_title: string | null;
  message_body: string | null;
};

type Stats = { accounts: number; new_accounts_week: number; open_plans: number; joins_week: number; open_reports: number };

type Banned = { id: string; first_name: string | null; banned_at: string | null; reports: number };

type Feedback = { id: number; body: string; page: string | null; created_at: string; user_id: string | null; user_name: string | null };

const REASONS: Record<string, string> = {
  harassment: "Harassment",
  spam: "Spam",
  unsafe: "Felt unsafe",
  fake: "Fake account",
  other: "Something else",
};

const small = "min-h-11 rounded-full border border-line px-4 text-sm font-medium";

async function Admin() {
  const { supabase, timeZone } = await getMe();
  const { data: ok } = await supabase.rpc("is_admin");
  // Anyone else gets the ordinary "page not found", so the page's existence isn't shown.
  if (!ok) notFound();
  const [{ data: r }, { data: f }, { data: b }, { data: st }] = await Promise.all([
    supabase.rpc("admin_reports"),
    supabase.rpc("admin_feedback"),
    supabase.rpc("admin_banned"),
    supabase.rpc("admin_stats"),
  ]);
  const stats = st as Stats | null;
  const banned = (b ?? []) as Banned[];
  const reports = (r ?? []) as Report[];
  const feedback = (f ?? []) as Feedback[];
  const open = reports.filter((x) => x.status === "open").length;

  return (
    <div className="space-y-6">
      {stats && (
        <section aria-label="App numbers">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { label: "Accounts", value: stats.accounts },
              { label: "New this week", value: stats.new_accounts_week },
              { label: "Open plans", value: stats.open_plans },
              { label: "Joins this week", value: stats.joins_week },
              { label: "Open reports", value: stats.open_reports },
            ].map((x) => (
              <div key={x.label} className="rounded-card border border-line bg-surface p-3">
                <dt className="text-xs text-muted">{x.label}</dt>
                <dd className="text-2xl font-semibold">{x.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="reports" className="space-y-3">
        <h2 id="reports" className="font-semibold">
          Reports <span className="font-normal text-muted">· {open} open of {reports.length}</span>
        </h2>
        {reports.length === 0 ? (
          <p className="rounded-card bg-bg p-4 text-sm text-muted">No reports yet.</p>
        ) : (
          <ul className="space-y-3">
            {reports.map((x) => (
              <li key={x.id} className="space-y-2 rounded-card border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{REASONS[x.reason] ?? x.reason}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${x.status === "open" ? "bg-accent-soft text-accent" : "bg-bg text-muted"}`}
                  >
                    {x.status === "open" ? "Open" : x.status === "actioned" ? "Acted on" : "Looked at"}
                  </span>
                  <span className="text-sm text-muted">{friendlyTime(x.created_at, timeZone)}</span>
                </div>
                <p className="text-sm">
                  <Link href={`/u/${x.reporter_id}`} className="underline underline-offset-2">
                    {x.reporter_name ?? "Someone"}
                  </Link>{" "}
                  reported{" "}
                  {x.reported_user_id ? (
                    <Link href={`/u/${x.reported_user_id}`} className="font-medium underline underline-offset-2">
                      {x.reported_name ?? "someone"}
                    </Link>
                  ) : (
                    "a plan"
                  )}
                  {x.reported_banned && <span className="text-muted"> (banned)</span>}
                  {x.post_id && (
                    <>
                      {" "}
                      about{" "}
                      <Link href={`/p/${x.post_id}`} className="underline underline-offset-2">
                        {x.post_title ?? "a plan"}
                      </Link>
                    </>
                  )}
                </p>
                {x.details && <p className="rounded-xl bg-bg p-3 text-sm">“{x.details}”</p>}
                {x.message_body && (
                  <p className="rounded-xl bg-bg p-3 text-sm">
                    <span className="block text-xs text-muted">Reported message</span>
                    {x.message_body}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {x.status === "open" ? (
                    <>
                      <form action={setReportStatus}>
                        <input type="hidden" name="id" value={x.id} />
                        <input type="hidden" name="status" value="reviewed" />
                        <button className={small}>Mark looked at</button>
                      </form>
                      <form action={setReportStatus}>
                        <input type="hidden" name="id" value={x.id} />
                        <input type="hidden" name="status" value="actioned" />
                        <button className={small}>Mark acted on</button>
                      </form>
                    </>
                  ) : (
                    <form action={setReportStatus}>
                      <input type="hidden" name="id" value={x.id} />
                      <input type="hidden" name="status" value="open" />
                      <button className={small}>Open again</button>
                    </form>
                  )}
                  {x.reported_user_id && (
                    <form action={setBan}>
                      <input type="hidden" name="userId" value={x.reported_user_id} />
                      <input type="hidden" name="ban" value={x.reported_banned ? "no" : "yes"} />
                      <button
                        className={`${small} ${x.reported_banned ? "" : "border-red-300 text-red-700 dark:border-red-800 dark:text-red-300"}`}
                        aria-label={`${x.reported_banned ? "Unban" : "Ban"} ${x.reported_name ?? "this account"}`}
                      >
                        {x.reported_banned ? "Unban" : "Ban account"}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">A banned account&apos;s plans disappear, and it can&apos;t post, join or send messages.</p>
      </section>

      <section aria-labelledby="banned" className="space-y-3">
        <h2 id="banned" className="font-semibold">
          Banned accounts <span className="font-normal text-muted">· {banned.length}</span>
        </h2>
        {banned.length === 0 ? (
          <p className="rounded-card bg-bg p-4 text-sm text-muted">No banned accounts.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {banned.map((x) => (
              <li key={x.id} className="flex min-h-14 items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${x.id}`} className="font-medium underline underline-offset-2">
                    {x.first_name ?? "Someone"}
                  </Link>
                  <p className="text-xs text-muted">
                    {x.banned_at ? `Banned ${friendlyTime(x.banned_at, timeZone)}` : "Banned earlier"}
                    {` · ${x.reports} ${x.reports === 1 ? "report" : "reports"}`}
                  </p>
                </div>
                <form action={setBan}>
                  <input type="hidden" name="userId" value={x.id} />
                  <input type="hidden" name="ban" value="no" />
                  <button className={small} aria-label={`Unban ${x.first_name ?? "this account"}`}>
                    Unban
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="feedback" className="space-y-3">
        <h2 id="feedback" className="font-semibold">
          Feedback <span className="font-normal text-muted">· {feedback.length}</span>
        </h2>
        {feedback.length === 0 ? (
          <p className="rounded-card bg-bg p-4 text-sm text-muted">No feedback yet.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {feedback.map((x) => (
              <li key={x.id} className="space-y-1 p-4">
                <p className="whitespace-pre-wrap text-sm">{x.body}</p>
                <p className="text-xs text-muted">
                  {x.user_id ? (
                    <Link href={`/u/${x.user_id}`} className="underline underline-offset-2">
                      {x.user_name ?? "Someone"}
                    </Link>
                  ) : (
                    "Someone"
                  )}
                  {" · "}
                  {friendlyTime(x.created_at, timeZone)}
                  {x.page && ` · from ${x.page}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Reports and feedback</h1>
      <Suspense fallback={<ListSkeleton />}>
        <Admin />
      </Suspense>
    </>
  );
}
