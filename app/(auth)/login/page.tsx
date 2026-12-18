import { LoginForm } from "@/components/auth/LoginForm";

export const metadata = { title: "Sign in · Join Me" };

export default function LoginPage() {
  return (
    <>
      <p className="mt-2 text-muted">
        See a plan nearby, tap Join, chat, and meet in a public place. It&apos;s we, not I.
      </p>
      <LoginForm />
    </>
  );
}
