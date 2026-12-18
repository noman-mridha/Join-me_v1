import { Suspense } from "react";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "About you · Join Me" };

async function OnboardingData() {
  const supabase = await createClient();
  const [{ data: areas }, { data: categories }] = await Promise.all([
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
    supabase.from("categories").select("id, name, emoji").eq("is_system", true).order("sort_order"),
  ]);
  return <OnboardingForm areas={areas ?? []} categories={categories ?? []} />;
}

export default function OnboardingPage() {
  return (
    <>
      <h1 className="mt-6 text-xl font-semibold">A little about you</h1>
      <p className="mt-1 text-muted">Only your first name and area are ever shown to others.</p>
      <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
        <OnboardingData />
      </Suspense>
    </>
  );
}
