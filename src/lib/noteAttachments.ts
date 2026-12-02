"use client";

import { useSyncExternalStore } from "react";
import type { User } from "firebase/auth";
import { arrayRemove, arrayUnion, doc, updateDoc } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { apiHeaders, getDb, getFileStorage } from "@/lib/firebase";
import type { NoteAttachment } from "@/lib/blocks";
import { shrinkImage } from "@/lib/shrinkImage";

/*
  Attaching files to notes, in three steps:
    1. upload the file to Firebase Storage (with a progress %),
    2. ask our server for its text (/api/extract-text),
    3. add the attachment to the note with arrayUnion (adds one item to the
       list without overwriting anything else, so it never loses an edit).
  The work runs here, outside the page, so it finishes even if you switch
  pages. Progress per note is kept in a tiny store for the editor to show.
*/

export type UploadProgress = { fileName: string; stage: "uploading" | "reading" | "error"; percent: number; error?: string };

let progress: Record<string, UploadProgress | undefined> = {}; // noteId → current upload
const listeners = new Set<() => void>();

function setProgress(noteId: string, value: UploadProgress | undefined) {
  progress = { ...progress, [noteId]: value };
  listeners.forEach((listener) => listener());
}

export function useUploadProgress(noteId: string): UploadProgress | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => progress[noteId],
    () => undefined,
  );
}

/** Is a file being uploaded right now? */
export function anyUpload(): boolean {
  return Object.values(progress).some((upload) => upload !== undefined && upload.stage !== "error");
}

export function clearUploadProgress(noteId: string) {
  setProgress(noteId, undefined);
}

/** "Lecture 3 (final).pdf" → "Lecture-3-final-.pdf": safe characters for a storage path. */
function safeName(name: string): string {
  return name.replace(/[^\w.-]+/g, "-").slice(-80);
}

/**
 * `owner`: pages use this too. The file always goes in the same Storage folder (the
 * security rule covers it); only the Firestore document it's listed on differs.
 */
export async function attachFile(user: User, noteId: string, original: File, owner: { collection: "notes" | "pages"; id?: string } = { collection: "notes" }): Promise<void> {
  const file = await shrinkImage(original); // big photos get smaller first
  const id = owner.id ?? crypto.randomUUID();
  const path = `users/${user.uid}/notes/${noteId}/${id}-${safeName(file.name)}`;
  setProgress(noteId, { fileName: file.name, stage: "uploading", percent: 0 });

  try {
    // 1. Upload, reporting progress
    await new Promise<void>((resolve, reject) => {
      const task = uploadBytesResumable(ref(getFileStorage(), path), file, { contentType: file.type });
      task.on(
        "state_changed",
        (snapshot) => setProgress(noteId, { fileName: file.name, stage: "uploading", percent: Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100) }),
        reject,
        () => resolve(),
      );
    });

    // 2. Get its text (a failure here still keeps the file)
    setProgress(noteId, { fileName: file.name, stage: "reading", percent: 100 });
    let text = "";
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/extract-text", { method: "POST", headers: await apiHeaders(user, false), body });
      const data = (await response.json().catch(() => ({}))) as { text?: string };
      if (response.ok) text = data.text ?? "";
    } catch {
      // keep text empty: the file is still attached
    }

    // 3. Add it to the note
    const attachment: NoteAttachment = { id, name: file.name, path, contentType: file.type, size: file.size, uploadedAt: new Date().toISOString(), text };
    await updateDoc(doc(getDb(), "users", user.uid, owner.collection, noteId), { attachments: arrayUnion(attachment) });
    setProgress(noteId, undefined);
  } catch (error) {
    console.error("Attaching failed:", error);
    setProgress(noteId, { fileName: file.name, stage: "error", percent: 0, error: "Couldn't upload that file. Check your connection and try again." });
  }
}

/** Remove one attachment: the file in Storage and its entry on the note. */
export async function removeAttachment(user: User, noteId: string, attachment: NoteAttachment, collection: "notes" | "pages" = "notes"): Promise<void> {
  await deleteObject(ref(getFileStorage(), attachment.path)).catch(() => {}); // already gone is fine
  await updateDoc(doc(getDb(), "users", user.uid, collection, noteId), { attachments: arrayRemove(attachment) });
}

/** Delete every attached file of a note (used before deleting the note). */
export async function deleteAllAttachments(attachments: NoteAttachment[]): Promise<void> {
  await Promise.all(attachments.map((file) => deleteObject(ref(getFileStorage(), file.path)).catch(() => {})));
}

/** A temporary link to open or download the file. */
export function attachmentUrl(attachment: NoteAttachment): Promise<string> {
  return getDownloadURL(ref(getFileStorage(), attachment.path));
}
