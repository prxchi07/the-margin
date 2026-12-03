"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { moveToTrash } from "@/lib/trashStore";
import { useAuth } from "@/components/auth/AuthProvider";

/*
  useUserCollection — a live list of documents stored under the signed-in
  user: users/{uid}/{name}/{item.id}.

  onSnapshot "subscribes" to the collection: Firestore sends the current
  documents straight away and again every time anything changes — from this
  tab, another tab, or your phone. (Same Observer idea as useLocalStorage.)

  Writes show up instantly because Firestore updates its local copy first,
  then syncs to the server in the background ("latency compensation").

  <T extends { id: string }> means: works for any type, as long as it has
  an id field — like a bounded generic `<T extends HasId>` in Java.
*/
const NOTHING: never[] = []; // one constant, so "no items" is always the same object

export function useUserCollection<T extends { id: string }>(name: string) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  // Remember WHICH user and collection the items belong to, so we never show
  // one account's data to another account after switching users.
  const [snapshot, setSnapshot] = useState<{ key: string; items: T[] } | null>(null);
  const key = `${uid}/${name}`;

  useEffect(() => {
    if (uid === null) return;
    const ref = collection(getDb(), "users", uid, name);
    const unsubscribe = onSnapshot(
      ref,
      (result) => setSnapshot({ key, items: result.docs.map((document) => document.data() as T) }),
      (error) => console.error(`Could not load ${name}:`, error),
    );
    return unsubscribe; // stop listening when the component goes away
  }, [uid, name, key]);

  const loading = snapshot === null || snapshot.key !== key;
  const items = loading ? NOTHING : snapshot.items;

  /** Create or replace one item (its id is the document id). */
  const save = useCallback(
    (item: T) => {
      if (uid === null) return;
      // We don't await: the UI updates from the local copy immediately.
      setDoc(doc(getDb(), "users", uid, name, item.id), item).catch((error) =>
        console.error(`Could not save to ${name}:`, error),
      );
    },
    [uid, name],
  );

  /** Change only some fields of one item (merge), leaving its other fields alone. */
  const update = useCallback(
    (id: string, changes: Partial<T>) => {
      if (uid === null) return;
      setDoc(doc(getDb(), "users", uid, name, id), changes as object, { merge: true }).catch((error) =>
        console.error(`Could not update ${name}:`, error),
      );
    },
    [uid, name],
  );

  /** Delete = move to the trash (30 days, with an Undo note). */
  const remove = useCallback(
    (id: string) => {
      if (uid === null) return;
      const item = items.find((candidate) => candidate.id === id);
      if (!item) return; // already gone
      moveToTrash(uid, [{ collection: name, id, data: item as Record<string, unknown> }]).catch(() => {}); // it reports its own errors
    },
    [uid, name, items],
  );

  return { items, loading, save, update, remove };
}
