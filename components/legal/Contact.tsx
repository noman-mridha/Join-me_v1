import { CONTACT_EMAIL } from "@/lib/env";

/** How to reach the team, if an inbox is set up; otherwise point to the Report button. */
export function Contact() {
  return CONTACT_EMAIL ? (
    <>
      email us at{" "}
      <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent underline">
        {CONTACT_EMAIL}
      </a>
    </>
  ) : (
    <>use the Report button in the app, and we will get back to you</>
  );
}
