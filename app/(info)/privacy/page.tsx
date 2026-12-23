import type { Metadata } from "next";
import { Contact } from "@/components/legal/Contact";

export const metadata: Metadata = {
  title: "Privacy Policy · Join Me",
  description: "What Join Me keeps about you, who can see it, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-sm text-muted">Last updated: 23 December 2026</p>
      <p>This page explains, in plain words, what Join Me keeps about you, why, and what you can do about it.</p>

      <h2>What we keep</h2>
      <ul>
        <li>Your email address (or phone number, if you sign in with one), so you can log in.</li>
        <li>Your first name, area, interests, and, if you add them, your photo, bio and hobbies.</li>
        <li>The plans you post or join, and the messages you send in chats.</li>
        <li>Your &quot;I&apos;m free&quot; statuses, reports you send, and people you block.</li>
        <li>Feedback you send from the Me page. Only the Join Me team reads it.</li>
        <li>When you agreed to these rules, and basic notices we send you inside the app.</li>
        <li>
          Visit counts: which pages are opened and how often, using Vercel Web Analytics. It stores no names, emails
          or cookies, so we can&apos;t tell who visited.
        </li>
      </ul>

      <h2>Who can see what</h2>
      <ul>
        <li>Other members can see your first name, area, photo, bio, interests, hobbies and the meetups you hosted.</li>
        <li>Only people in the same chat can read its messages.</li>
        <li>Other members never see your email address or phone number. Only the Join Me team can, to run the service.</li>
        <li>
          Your &quot;I&apos;m free&quot; taps are not shown with your name. Names are shown only when everyone in a match says
          yes.
        </li>
        <li>People you block can&apos;t see your plans or profile, and they are not told.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>
        Only to run Join Me: to log you in, show plans, connect people, keep chats working, and look into reports. We don&apos;t
        sell your information, and we don&apos;t show ads.
      </p>

      <h2>Where it is stored</h2>
      <p>
        Your information is stored by Supabase (our database) and the site runs on Vercel, both in Singapore. Login codes are
        sent by email. These companies only handle the data so the app can work.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your information while you have an account. When you delete your account, we delete your profile, plans,
        chats, taps and notices. A report you sent about someone else may be kept so we can keep people safe.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can change your profile at any time on the Me page.</li>
        <li>You can delete your account on the Me page. This removes your information.</li>
        <li>You can download a copy of your information on the Me page (Download my data).</li>
        <li>For any other question, <Contact />.</li>
      </ul>

      <h2>Age</h2>
      <p>Join Me is only for people aged 18 or older.</p>

      <h2>Changes</h2>
      <p>If we change this page in a big way, we will tell you in the app and ask you to agree again.</p>
    </>
  );
}
