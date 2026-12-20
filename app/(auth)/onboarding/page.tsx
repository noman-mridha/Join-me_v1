import { Suspense } from "react";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { createClient } from "@/lib/supabase/server";
import { FormSkeleton } from "@/components/ui/Skeleton";

export const metadata = { title: "About you · Join Me" };

async function OnboardingData() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, emoji")
    .eq("is_system", true)
    .order("sort_order");
  return <OnboardingForm categories={categories ?? []} />;
}

export default function OnboardingPage() {
  return (
    <>
      <h1 className="mt-6 text-xl font-semibold">A little about you</h1>
      <p className="mt-1 text-muted">Others only see your first name and what you add to your profile.</p>
      <Suspense fallback={<div className="mt-8"><FormSkeleton /></div>}>
        <OnboardingData />
      </Suspense>
    </>
  );
}
