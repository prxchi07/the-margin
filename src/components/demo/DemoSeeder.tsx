"use client";

import { useEffect, useRef, useState } from "react";
import { doc, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";
import { demoDocs, demoProfile } from "@/lib/demoData";
import { todayKey } from "@/lib/dates";

/*
  Fills a brand-new demo (guest) account with the sample semester, in one
  batch, then the profile write makes the app show the front page.
  Shown instead of onboarding for guest accounts.
*/
export default function DemoSeeder() {
  const { user } = useAuth();
  const started = useRef(false); // run once, even if React renders twice in development
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || started.current) return;
    started.current = true;
    const db = getDb();
    const batch = writeBatch(db);
    for (const item of demoDocs(todayKey())) batch.set(doc(db, "users", user.uid, item.collection, item.id), item.data);
    batch.set(doc(db, "users", user.uid, "settings", "profile"), demoProfile()); // last: this flips the app to the front page
    batch.commit().catch((err) => {
      console.error("Demo setup failed:", err);
      setError("Couldn't set up the demo. Reload to try again.");
    });
  }, [user]);

  return <p className="mt-16 text-center font-hand text-3xl text-text-muted">{error || "Printing your demo edition…"}</p>;
}
