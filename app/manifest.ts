import type { MetadataRoute } from "next";

// Lets friends "Add to Home Screen" so Join Me opens like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Join Me",
    short_name: "Join Me",
    description: "See an activity, tap Join, chat, meet in public.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
