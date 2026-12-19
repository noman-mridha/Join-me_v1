/**
 * Spots messages that may need a second look: a phone number, a request for money,
 * or a request for a password or login code. It only warns. Nothing is blocked or saved.
 * Works on English, Banglish and Bangla text.
 */

export type SafetyFlags = { phone: boolean; money: boolean; login: boolean };

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";

function toAsciiDigits(text: string) {
  return text.replace(/[০-৯]/g, (d) => String(BANGLA_DIGITS.indexOf(d)));
}

/** 10 or more digits in a row, allowing spaces, dashes, dots, brackets and a leading +. */
function hasPhoneNumber(text: string) {
  const runs = toAsciiDigits(text).match(/\+?\d[\d\s().-]{8,}\d/g) ?? [];
  return runs.some((run) => run.replace(/\D/g, "").length >= 10);
}

const MONEY = [
  /\bbkash\b/, /\bbikash\b/, /\bnagad\b/, /\brocket (e|number|no|account)\b/, /\bupay\b/,
  /\bsend (me )?money\b/, /\bneed (some )?money\b/, /\bpay(ment)? (me|first|in advance)\b/, /\badvance (payment|money|taka)\b/,
  /\btop[ -]?up\b/, /\brecharge\b/, /\bgift ?cards?\b/, /\bloan\b/, /\bborrow\b/, /\blend me\b/,
  /\btaka\b/, /\btk\b/, /৳/, /\bdhar\b/,
  /টাকা/, /বিকাশ/, /নগদ/, /রকেট/, /রিচার্জ/, /লোন/, /ধার/, /পেমেন্ট/,
];

const LOGIN = [
  /\botp\b/, /\bpass ?word\b/, /\bpasscode\b/, /\bpin\b/,
  /\b(login|log-in|log in|sign[ -]?in|verification|security|confirmation) code\b/,
  /\bcode (you|u) (got|received|get)\b/, /\bsend (me )?(the |your )?code\b/,
  /পাসওয়ার্ড/, /ওটিপি/, /পিন/, /কোডটা/, /কোড দাও/, /কোড দিন/,
];

export function checkMessage(body: string): SafetyFlags {
  const text = body.toLowerCase();
  return {
    phone: hasPhoneNumber(body),
    money: MONEY.some((re) => re.test(text)),
    login: LOGIN.some((re) => re.test(text)),
  };
}

/** Shown to the sender before a flagged message goes out. */
export function senderWarning(flags: SafetyFlags): string | null {
  if (flags.login) return "Never share passwords or login codes, not even with someone you trust. Send anyway?";
  if (flags.money) return "Asking for money, top-ups or loans is against the Community rules. Send anyway?";
  if (flags.phone) return "This message has a phone number. Only share your number once you trust the person. Send anyway?";
  return null;
}

/** Shown under a flagged message from someone else. */
export function readerWarning(flags: SafetyFlags): string | null {
  if (flags.login) return "Never share a password or login code. Join Me will never ask for one.";
  if (flags.money) return "Be careful: never send money to someone you haven't met. Use Report if this feels wrong.";
  return null;
}
