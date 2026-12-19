import type { Metadata } from "next";
import Link from "next/link";
import { Contact } from "@/components/legal/Contact";

export const metadata: Metadata = {
  title: "Terms · Join Me",
  description: "The simple terms for using Join Me.",
};

export default function TermsPage() {
  return (
    <>
      <h1>Terms of use</h1>
      <p className="text-sm text-muted">Last updated: 19 December 2026</p>
      <p>By using Join Me, you agree to these terms. Please read them; they are short.</p>

      <h2>1. Who can use Join Me</h2>
      <p>You must be 18 or older. You may have only one account, and the details you give must be true.</p>

      <h2>2. Follow the Community rules</h2>
      <p>
        You agree to follow our <Link href="/rules" className="text-accent underline">Community rules</Link>: be kind, meet in
        public places, and never ask for money.
      </p>

      <h2>3. You are responsible for your meetups</h2>
      <p>
        Join Me helps people find each other. We don&apos;t check every person, and we are not there when you meet. Take care,
        meet in public, and leave if you feel unsafe. If you are in danger, call 999.
      </p>

      <h2>4. What you post</h2>
      <p>
        You are responsible for the plans, messages and photos you share. Don&apos;t post anything illegal, harmful, or that
        belongs to someone else. We may remove anything that breaks these terms.
      </p>

      <h2>5. Closing accounts</h2>
      <p>
        You can delete your account at any time on the Me page. We may stop or close an account that breaks these terms or the
        Community rules.
      </p>

      <h2>6. The service</h2>
      <p>
        Join Me is free. We work hard to keep it running, but it may sometimes be down or change. We are not responsible for
        what other members do.
      </p>

      <h2>7. Your information</h2>
      <p>
        Our <Link href="/privacy" className="text-accent underline">Privacy Policy</Link> explains what we keep and why.
      </p>

      <h2>8. Changes and questions</h2>
      <p>
        If we change these terms in a big way, we will tell you in the app. If you have a question, <Contact />.
      </p>
    </>
  );
}
