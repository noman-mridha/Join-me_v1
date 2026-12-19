import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Community rules · Join Me",
  description: "Simple rules that keep Join Me safe and friendly.",
};

export default function RulesPage() {
  return (
    <>
      <h1>Community rules</h1>
      <p>Join Me helps people find others to play, walk or talk with. These rules keep it safe and friendly for everyone.</p>

      <h2>1. You must be 18 or older</h2>
      <p>Join Me is only for adults. If we think someone is under 18, we will close their account.</p>

      <h2>2. Be kind and respectful</h2>
      <ul>
        <li>No insults, threats, hate or bullying.</li>
        <li>No sexual messages or pictures.</li>
        <li>If someone says no or stops replying, leave them alone.</li>
      </ul>

      <h2>3. Meet in public places</h2>
      <ul>
        <li>Meet at a café, park, club or another busy public place.</li>
        <li>Never ask someone to come to your home, and don&apos;t go to theirs on a first meeting.</li>
        <li>Tell a friend or family member where you are going.</li>
      </ul>

      <h2>4. No money, no selling</h2>
      <ul>
        <li>Don&apos;t ask anyone for money, top-ups, gift cards or loans.</li>
        <li>Don&apos;t sell things, accounts or services here.</li>
        <li>Never share passwords or login codes, not even for a game.</li>
      </ul>

      <h2>5. Be yourself</h2>
      <ul>
        <li>Use your real first name and your own photo.</li>
        <li>One account per person. No fake accounts.</li>
      </ul>

      <h2>6. Keep plans honest</h2>
      <ul>
        <li>Only post plans you really mean to do.</li>
        <li>If you can&apos;t come, leave the plan or tell the group early.</li>
      </ul>

      <h2>7. &ldquo;Someone to talk to&rdquo; plans</h2>
      <ul>
        <li>Listen kindly and don&apos;t judge. Keep what you hear private.</li>
        <li>Join Me is not a crisis or counselling service, and people here are not doctors.</li>
        <li>If someone may be in danger, call the local emergency number (999 in Bangladesh) straight away.</li>
      </ul>

      <h2>If something goes wrong</h2>
      <p>
        Tap the <strong>⋯</strong> button on a plan, a profile or a chat to report or block someone. Reports are private: the
        person is not told who reported them. If you are in danger, call <strong>999</strong> first.
      </p>
      <p>
        When people break these rules, we may warn them, stop them from using Join Me for a while, or close their account for
        good.
      </p>
    </>
  );
}
