import type { Metadata, Viewport } from "next";
import { Hind_Siliguri } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { TimeZoneCookie } from "@/components/time/TimeZoneCookie";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

// Bangla-capable font so Bangla names render correctly.
const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Join Me",
  description: "See an activity, tap Join, chat, meet in public.",
  appleWebApp: { capable: true, title: "Join Me", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Keeps the chat composer above the phone keyboard.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f141b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hind.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <TimeZoneCookie />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
