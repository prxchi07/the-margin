"use client";

import { useSyncExternalStore } from "react";
import { collection, deleteDoc, doc, getDocs, query, setDoc, where, writeBatch } from "firebase/firestore";
import { deleteObject, ref } from "firebase/storage";
import { getDb, getFileStorage } from "@/lib/firebase";
import { expiryCutoff, filesIn, packTrash, unpackTrash, type TrashDoc, type TrashItem } from "@/lib/trash";

const BATCH_LIMIT = 400; // Firestore allows 500 writes in one all-or-nothing batch

// ---------- the "Undo" note (a small app-wide store, like celebrate.ts) ----------
export type UndoNote = { uid: string; title: string; parts: TrashDoc[] } | null;
let note: UndoNote = null;
const listeners = new Set<() => void>();
export function setUndoNote(next: UndoNote) {
  note = next;
  listeners.forEach((listener) => listener());
}
export function useUndoNote(): UndoNote {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => note,
    () => null,
  );
}

// ---------- moving things in and out ----------

/**
 * Delete items by moving them to the trash. The copy is always written before
 * (or in the same all-or-nothing batch as) the delete, so nothing can be lost between.
 */
export async function moveToTrash(uid: string, items: TrashItem[]): Promise<void> {
  if (items.length === 0) return;
  const db = getDb();
  const parts = packTrash(items, crypto.randomUUID(), new Date().toISOString());
  const trashRef = (part: TrashDoc) => doc(db, "users", uid, "trash", part.id);
  const itemRef = (item: TrashItem) => doc(db, "users", uid, item.collection, item.id);

  let writing: Promise<void>;
  if (parts.length + items.length <= BATCH_LIMIT) {
    const batch = writeBatch(db);
    parts.forEach((part) => batch.set(trashRef(part), part));
    items.forEach((item) => batch.delete(itemRef(item)));
    writing = batch.commit();
  } else {
    writing = (async () => {
      for (const part of parts) await setDoc(trashRef(part), part);
      for (let start = 0; start < items.length; start += BATCH_LIMIT) {
        const batch = writeBatch(db);
        items.slice(start, start + BATCH_LIMIT).forEach((item) => batch.delete(itemRef(item)));
        await batch.commit();
      }
    })();
  }
  // The screen updates from the local copy straight away, so the note can too
  setUndoNote({ uid, title: parts[0].title, parts });
  await writing.catch((error) => {
    console.error("Could not move to trash:", error);
    setUndoNote(null);
    throw error;
  });
}

/** Put everything back where it was. The trash copy goes last. */
export async function restoreFromTrash(uid: string, parts: TrashDoc[]): Promise<void> {
  const db = getDb();
  const items = parts.flatMap(unpackTrash);
  if (items.length === 0) throw new Error("Nothing to restore.");
  for (let start = 0; start < items.length; start += BATCH_LIMIT) {
    const batch = writeBatch(db);
    items.slice(start, start + BATCH_LIMIT).forEach((item) => batch.set(doc(db, "users", uid, item.collection, item.id), item.data));
    await batch.commit();
  }
  await Promise.all(parts.map((part) => deleteDoc(doc(db, "users", uid, "trash", part.id))));
}

/** Gone for good: the copies and their uploaded files. */
export async function deleteForever(uid: string, parts: TrashDoc[]): Promise<void> {
  const files = parts.flatMap((part) => filesIn(unpackTrash(part), uid));
  await Promise.all(files.map((path) => deleteObject(ref(getFileStorage(), path)).catch(() => {}))); // already gone is fine
  await Promise.all(parts.map((part) => deleteDoc(doc(getDb(), "users", uid, "trash", part.id))));
}

/** Remove whatever has been in the trash for more than 30 days. */
export async function purgeExpired(uid: string): Promise<void> {
  const expired = await getDocs(query(collection(getDb(), "users", uid, "trash"), where("deletedAt", "<", expiryCutoff(Date.now()))));
  if (!expired.empty) await deleteForever(uid, expired.docs.map((snapshot) => snapshot.data() as TrashDoc));
}
