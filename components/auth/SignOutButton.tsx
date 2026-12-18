import { signOut } from "@/lib/actions/auth";

export function SignOutButton() {
  return (
    <form action={signOut} className="mt-6">
      <button type="submit" className="min-h-11 w-full rounded-card border border-line bg-surface font-medium">
        Sign out
      </button>
    </form>
  );
}
