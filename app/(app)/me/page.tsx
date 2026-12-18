import { EmptyState } from "@/components/ui/EmptyState";
import { SignOutButton } from "@/components/auth/SignOutButton";

export default function MePage() {
  return (
    <>
      <EmptyState emoji="🙂" title="Your profile" text="Your photo, interests and history come in a later step." />
      <SignOutButton />
    </>
  );
}
