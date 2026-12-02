"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";

const REPORT_EVERY_MS = 4 * 60_000;

/**
 * While a demo is open, tells the server so, and says goodbye when the window
 * closes. The server deletes the demo a while later (lib/demoCleanup.ts).
 * A reload says goodbye too, then the new page says hello again.
 */
export default function DemoPresence() {
  const { user } = useAuth();
  const guest = user?.isAnonymous ? user : null;

  useEffect(() => {
    if (!guest) return;
    let headers: Record<string, string> | null = null; // kept ready: there's no time to prepare them while closing
    const send = (event: "seen" | "end") => {
      if (!headers) return;
      // keepalive: lets the request finish even though the page is going away
      fetch("/api/demo", { method: "POST", headers, body: JSON.stringify({ event }), keepalive: true }).catch(() => {});
    };
    const hello = async () => {
      try {
        headers = await apiHeaders(guest);
        send("seen");
      } catch {
        // offline: the next report will do
      }
    };
    const goodbye = () => send("end");
    const back = () => { if (document.visibilityState === "visible") void hello(); };

    void hello();
    const timer = window.setInterval(() => void hello(), REPORT_EVERY_MS);
    window.addEventListener("pagehide", goodbye);
    window.addEventListener("pageshow", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", goodbye);
      window.removeEventListener("pageshow", back);
      document.removeEventListener("visibilitychange", back);
    };
  }, [guest]);
  return null;
}
