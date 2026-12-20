import Link from "next/link";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { Logo } from "@/components/ui/Logo";

/** Plain reading pages: rules, privacy, terms. Open to everyone. */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-2xl items-center px-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <article className="space-y-4 leading-relaxed [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
          {children}
        </article>
      </main>
      <footer className="border-t border-line pb-[env(safe-area-inset-bottom)]">
        <LegalLinks className="py-2" />
      </footer>
    </div>
  );
}
