import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { PHONE_LOGIN } from "@/lib/env";

export const metadata = { title: "Sign in · Join Me" };

async function Form({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = typeof next === "string" && /^\/(?!\/)[\w\-/]*$/.test(next) ? next : "/";
  return <LoginForm next={safe} phoneEnabled={PHONE_LOGIN} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <p className="mt-2 text-muted">
        See a plan nearby, tap Join, chat, and meet in a public place. It&apos;s we, not I.
      </p>
      <Suspense fallback={<LoginForm phoneEnabled={PHONE_LOGIN} />}>
        <Form searchParams={searchParams as Promise<{ next?: string }>} />
      </Suspense>
    </>
  );
}
