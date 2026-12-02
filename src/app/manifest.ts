import type { MetadataRoute } from "next";

/*
  The web app manifest: what lets phones "Add to Home screen" and open
  The Margin full-screen like a normal app (a PWA, Progressive Web App).
  Next.js serves this at /manifest.webmanifest.
  Colours here can't use CSS variables (the browser reads them before any
  CSS loads), so they repeat the Paper theme's values.
*/
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Margin",
    short_name: "The Margin",
    description: "Your semester, printed fresh each day: tasks, attendance, syllabus, flashcards and focus.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0e6",
    theme_color: "#fbf8f0",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
