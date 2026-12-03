"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useUserCollection } from "@/hooks/useUserCollection";
import { useNowMinutes } from "@/hooks/useNowMinutes";
import { useToday } from "@/hooks/useToday";
import { daysLeft, groupTrash, kindLabels, TRASH_DAYS, type TrashDoc, type TrashGroup } from "@/lib/trash";
import { deleteForever, restoreFromTrash, setUndoNote } from "@/lib/trashStore";
import EmptyState from "@/components/ui/EmptyState";
import { cardClasses, secondaryButton } from "@/components/ui/styles";

export default function TrashView() {
  const { user } = useAuth();
  const { items, loading } = useUserCollection<TrashDoc>("trash");
  const today = useToday();
  const nowMinutes = useNowMinutes();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  if (loading || today === null || nowMinutes === null || !user) return <p className="text-sm text-text-muted">Looking in the bin…</p>;

  const groups = groupTrash(items);
  const now = Date.parse(`${today}T00:00:00`) + nowMinutes * 60_000;

  async function run(id: string, work: () => Promise<void>, done: string) {
    setBusy(id);
    setMessage("");
    setUndoNote(null); // an old Undo must not act on something we're changing now
    try {
      await work();
      setMessage(done);
    } catch (error) {
      console.error(error);
      setMessage("That didn't work. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-3 text-sm">
        <p className="flex-1 text-text-muted" role="status">{message || `Things stay here for ${TRASH_DAYS} days, then they're gone for good.`}</p>
        {groups.length > 0 && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm(`Delete all ${groups.length} for good? This can't be undone.`)) void run("all", () => deleteForever(user.uid, items), "Trash emptied.");
            }}
            className={`${secondaryButton} hover:text-danger`}
          >
            Empty trash
          </button>
        )}
      </div>
      <div className={cardClasses}>
        {groups.length === 0 ? (
          <EmptyState first={false}>Nothing in the trash.</EmptyState>
        ) : (
          <ul>
            {groups.map((group: TrashGroup) => (
              <li key={group.groupId} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule py-2 text-sm last:border-b-0">
                <span className="kicker w-24 shrink-0">{kindLabels[group.kind] ?? "Item"}</span>
                <span className="min-w-0 flex-1 truncate">{group.title}</span>
                <span className="text-xs text-text-muted">{daysLeft(group.deletedAt, now)} days left</span>
                <button type="button" disabled={busy !== null} onClick={() => void run(group.groupId, () => restoreFromTrash(user.uid, group.parts), `“${group.title}” is back.`)} className="text-accent hover:underline">Restore</button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    if (window.confirm(`Delete "${group.title}" for good? This can't be undone.`)) void run(group.groupId, () => deleteForever(user.uid, group.parts), "Deleted for good.");
                  }}
                  className="text-xs text-text-muted hover:text-danger"
                >
                  Delete forever
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
