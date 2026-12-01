import type { FocusSession } from "@/lib/timer";
import { formatMinutes } from "@/lib/timer";

type TodaySessionsProps = {
  sessions: FocusSession[]; // already filtered to today
};

export default function TodaySessions({ sessions }: TodaySessionsProps) {
  // reduce() adds up all the minutes: start at 0, add each session's minutes
  const totalMinutes = sessions.reduce((sum, session) => sum + session.minutes, 0);

  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-sm font-medium">Today</p>
        <p className="text-sm text-text-muted">
          {formatMinutes(totalMinutes)} focused · {sessions.length} {sessions.length === 1 ? "session" : "sessions"}
        </p>
      </div>

      {sessions.length === 0 ? (
        <p className="py-2 text-sm text-text-muted">Finish a focus session and it will be logged here.</p>
      ) : (
        <ul>
          {/* newest first (ISO timestamps sort correctly as text) */}
          {[...sessions].sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1)).map((session) => (
            <li key={session.id} className="flex justify-between gap-3 border-b border-border py-2 text-sm last:border-b-0">
              <span className="min-w-0 truncate">
                {session.taskTitle || "Unlabelled session"}
                {session.subject && <span className="ml-2 text-xs text-text-muted">{session.subject}</span>}
              </span>
              <span className="shrink-0 text-text-muted">
                {formatMinutes(session.minutes)} ·{" "}
                {new Date(session.endedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
