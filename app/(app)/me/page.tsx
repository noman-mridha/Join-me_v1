import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { DeleteAccount } from "@/components/profile/DeleteAccount";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { EditProfileForm } from "@/components/profile/EditProfileForm";
import { FeedbackForm } from "@/components/profile/FeedbackForm";
import { ProfileProgress } from "@/components/profile/ProfileProgress";
import { ProfileView } from "@/components/profile/ProfileView";
import { VerifyContact } from "@/components/profile/VerifyContact";
import { unblockUser } from "@/lib/actions/safety";
import { PHONE_LOGIN } from "@/lib/env";
import { getMe } from "@/lib/me";
import { ProfileSkeleton } from "@/components/ui/Skeleton";

async function Me() {
  const { supabase, userId, timeZone } = await getMe();
  const [view, { data: profile }, { data: interests }, { data: areas }, { data: categories }, { data: blocks }] =
    await Promise.all([
      ProfileView({ supabase, userId, tz: timeZone }),
      supabase.from("profiles").select("first_name, area_id, bio, hobbies, time_zone, prompts, languages, work, looking_for, avatar_url").eq("id", userId).single(),
      supabase.from("profile_interests").select("category_id").eq("profile_id", userId),
      supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
      supabase.from("categories").select("id, name, emoji").eq("is_system", true).order("sort_order"),
      supabase.rpc("get_my_blocks"),
    ]);
  const { data: auth } = await supabase.auth.getUser();
  const { data: admin } = await supabase.rpc("is_admin");
  const emailOk = Boolean(auth.user?.email && auth.user.email_confirmed_at);
  const phoneOk = Boolean(auth.user?.phone && auth.user.phone_confirmed_at);

  return (
    <div className="space-y-8">
      {view}
      <AvatarPicker />
      {profile && <ProfileProgress profile={profile} interests={(interests ?? []).length} />}

      {profile && (
        <details className="rounded-card border border-line bg-surface p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Edit profile</summary>
          <div className="mt-3">
            <EditProfileForm
              profile={profile}
              interests={(interests ?? []).map((i) => i.category_id)}
              areas={areas ?? []}
              categories={categories ?? []}
              timeZones={Intl.supportedValuesOf("timeZone")}
            />
          </div>
        </details>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Your account</h2>
        <p className="text-sm text-muted">Only you can see this. Others only see your first name and what you add to your profile.</p>
        <div className="space-y-2 rounded-card border border-line bg-surface p-4">
          {(phoneOk || PHONE_LOGIN) && (
            <div>
              <p className="text-sm font-medium">Phone number</p>
              {phoneOk ? <p className="text-sm text-green-700 dark:text-green-400">Verified ✓</p> : <VerifyContact kind="phone" />}
            </div>
          )}
          <div>
            <p className="text-sm font-medium">Email</p>
            {emailOk ? <p className="text-sm text-green-700 dark:text-green-400">Verified ✓</p> : <VerifyContact kind="email" />}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Blocked people</h2>
        {blocks && blocks.length > 0 ? (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {blocks.map((b) => (
              <li key={b.user_id} className="flex items-center justify-between px-4 py-2">
                <span>{b.first_name ?? "Someone"}</span>
                <form action={unblockUser}>
                  <input type="hidden" name="userId" value={b.user_id} />
                  <button className="min-h-11 px-2 text-sm text-accent underline">Unblock</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">You haven&apos;t blocked anyone.</p>
        )}
      </section>

      {admin && (
        <Link
          href="/admin"
          className="flex min-h-11 items-center justify-center rounded-card border border-accent font-medium text-accent"
        >
          Reports and feedback
        </Link>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Your data</h2>
        <p className="mb-2 text-sm text-muted">Save a copy of your profile, plans and the messages you sent, as one file.</p>
        <a
          href="/me/data"
          download
          className="flex min-h-11 items-center justify-center rounded-card border border-line bg-surface font-medium"
        >
          Download my data
        </a>
      </section>

      <section id="feedback" className="scroll-mt-20">
        <h2 className="mb-2 font-semibold">Something wrong? Tell us</h2>
        <FeedbackForm />
      </section>

      <div className="space-y-2">
        <SignOutButton />
        <DeleteAccount />
      </div>
      <LegalLinks />
    </div>
  );
}

export default function MePage() {
  return (
    <Suspense fallback={<ProfileSkeleton label="Loading your profile…" />}>
      <Me />
    </Suspense>
  );
}
