import { cookies } from "next/headers";
import { TZ_COOKIE } from "@/lib/constants";
import { DEFAULT_TIME_ZONE, isTimeZone } from "@/lib/time";

/**
 * The viewer's time zone: the one saved on their profile, else the one their phone reported
 * (a cookie set by <TimeZoneCookie />), else Dhaka.
 */
export async function viewerTimeZone(profileTz?: string | null): Promise<string> {
  if (isTimeZone(profileTz)) return profileTz;
  const fromPhone = (await cookies()).get(TZ_COOKIE)?.value;
  return isTimeZone(fromPhone) ? fromPhone : DEFAULT_TIME_ZONE;
}
