"use client";

import { useCallback, useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";

/*
  useUserDoc — one live settings document: users/{uid}/settings/{name}.
  Returns `fallback` until something has been saved.
*/
export function useUserDoc<T>(name: string, fallback: T) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const key = `${uid}/${name}`;
  const [snapshot, setSnapshot] = useState<{ key: string; value: T | null } | null>(null);

  useEffect(() => {
    if (uid === null) return;
    const unsubscribe = onSnapshot(
      doc(getDb(), "users", uid, "settings", name),
      (result) => setSnapshot({ key, value: result.exists() ? (result.data() as T) : null }),
      (error) => console.error(`Could not load settings/${name}:`, error),
    );
    return unsubscribe;
  }, [uid, name, key]);

  const loading = snapshot === null || snapshot.key !== key;
  // { ...fallback, ...saved }: start from the defaults, then overwrite with what was saved.
  // So if we add a new setting later, old saved documents still get its default.
  const value: T = !loading && snapshot.value !== null ? { ...fallback, ...snapshot.value } : fallback;

  const save = useCallback(
    (next: T) => {
      if (uid === null) return;
      setDoc(doc(getDb(), "users", uid, "settings", name), next as object).catch((error) =>
        console.error(`Could not save settings/${name}:`, error),
      );
    },
    [uid, name],
  );

  /*
    Change only some fields, leaving the rest of the document as it is.
    { merge: true } tells Firestore "update these fields" instead of
    "replace the whole document". Use this for small, separate changes
    (like the theme) so they can't overwrite other edits with an
    out-of-date copy — the classic "lost update" bug.
  */
  const update = useCallback(
    (changes: Partial<T>) => {
      if (uid === null) return;
      setDoc(doc(getDb(), "users", uid, "settings", name), changes as object, { merge: true }).catch((error) =>
        console.error(`Could not update settings/${name}:`, error),
      );
    },
    [uid, name],
  );

  return { value, loading, save, update };
}
