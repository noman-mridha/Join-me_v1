import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { DeleteAccount } from "@/components/profile/DeleteAccount";
import { EditProfileForm } from "@/components/profile/EditProfileForm";
import { ProfileView } from "@/components/profile/ProfileView";
import { unblockUser } from "@/lib/actions/safety";
import { getMe } from "@/lib/me";

async function Me() {
  const { supabase, userId } = await getMe();
  const [view, { data: profile }, { data: interests }, { data: areas }, { data: categories }, { data: blocks }] =
    await Promise.all([
      ProfileView({ supabase, userId }),
      supabase.from("profiles").select("first_name, area_id, bio, hobbies").eq("id", userId).single(),
      supabase.from("profile_interests").select("category_id").eq("profile_id", userId),
      supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
      supabase.from("categories").select("id, name, emoji").eq("is_system", true).order("sort_order"),
      supabase.rpc("get_my_blocks"),
    ]);

  return (
    <div className="space-y-8">
      {view}
      <AvatarPicker />

      {profile && (
        <details className="rounded-card border border-line bg-surface p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Edit profile</summary>
          <div className="mt-3">
            <EditProfileForm
              profile={profile}
              interests={(interests ?? []).map((i) => i.category_id)}
              areas={areas ?? []}
              categories={categories ?? []}
            />
          </div>
        </details>
      )}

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

      <div className="space-y-2">
        <SignOutButton />
        <DeleteAccount />
      </div>
    </div>
  );
}

export default function MePage() {
  return (
    <Suspense fallback={<p className="mt-8 text-center text-muted">Loading your profile…</p>}>
      <Me />
    </Suspense>
  );
}
