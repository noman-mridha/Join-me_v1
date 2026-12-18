import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

// Placeholder: the real chat (messages, quick replies, safety banner) is the next step.
export default function ChatPage() {
  return (
    <>
      <EmptyState emoji="💬" title="You're in!" text="The chat screen comes in the next step." />
      <Link href="/" className="mt-4 block text-center text-muted underline">
        Back to plans
      </Link>
    </>
  );
}
