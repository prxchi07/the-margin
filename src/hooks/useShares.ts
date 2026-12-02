"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";
import type { DeckPayload, Share, TimetablePayload } from "@/lib/share";
import { makeShareCode } from "@/lib/share";

/*
  Reading and writing shares (top-level shares/{code}, see firestore.rules).
  `createShare` retries with a new code in the very unlikely case the code
  is already taken (the rules refuse to overwrite an existing share).
*/
export function useShares() {
  const { user } = useAuth();
  const [mine, setMine] = useState<Share[] | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getDocs(query(collection(getDb(), "shares"), where("ownerUid", "==", user.uid)))
      .then((result) => {
        if (!cancelled) setMine(result.docs.map((d) => d.data() as Share).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
      })
      .catch((error) => console.error("Could not load your shares:", error));
    return () => {
      cancelled = true;
    };
  }, [user, version]);

  const createShare = useCallback(
    async (type: "deck" | "timetable", title: string, payload: DeckPayload | TimetablePayload): Promise<string> => {
      if (!user) throw new Error("Sign in first.");
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = makeShareCode();
        try {
          await setDoc(doc(getDb(), "shares", code), {
            code,
            type,
            title,
            ownerUid: user.uid,
            ownerName: user.displayName ?? "A classmate",
            createdAt: new Date().toISOString(),
            payload,
          });
          setVersion((v) => v + 1);
          return code;
        } catch (error) {
          if (attempt === 2) throw error;
        }
      }
      throw new Error("Couldn't create a share code.");
    },
    [user],
  );

  /** The share with this code, or null if there's none. */
  const loadShare = useCallback(async (code: string): Promise<Share | null> => {
    const snapshot = await getDoc(doc(getDb(), "shares", code));
    return snapshot.exists() ? (snapshot.data() as Share) : null;
  }, []);

  const deleteShare = useCallback(async (code: string) => {
    await deleteDoc(doc(getDb(), "shares", code));
    setVersion((v) => v + 1);
  }, []);

  return { mine, createShare, loadShare, deleteShare };
}
