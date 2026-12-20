import { LegalLinks } from "@/components/legal/LegalLinks";
import { Logo } from "@/components/ui/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
      <p className="text-2xl font-bold tracking-tight">
        <Logo />
      </p>
      {children}
      <LegalLinks className="mt-auto pt-8" />
    </main>
  );
}
