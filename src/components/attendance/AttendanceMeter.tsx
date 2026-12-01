import type { AttendanceSummary } from "@/lib/attendance";
import { attendanceAdvice, formatPercent, levelStyles } from "@/lib/attendance";

type AttendanceMeterProps = {
  summary: AttendanceSummary;
  showAdvice?: boolean;
};

// Percentage, a bar with a marker at the required %, and (optionally) one line of advice.
export default function AttendanceMeter({ summary, showAdvice = true }: AttendanceMeterProps) {
  const style = levelStyles[summary.level];
  const width = summary.percent === null ? 0 : Math.min(100, summary.percent);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className={`font-semibold ${style.text}`}>{formatPercent(summary.percent)}</span>
        <span className="text-xs text-text-muted">
          {summary.attended}/{summary.total} · needs {summary.rule}%
        </span>
      </div>
      <div className="relative mt-1 h-1.5 rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${width}%` }} />
        {/* small tick showing where the minimum is */}
        <div className="absolute -top-0.5 h-2.5 w-0.5 bg-text-muted" style={{ left: `${summary.rule}%` }} aria-hidden="true" />
      </div>
      {showAdvice && <p className={`mt-1 text-xs ${summary.level === "low" ? "text-danger" : "text-text-muted"}`}>{attendanceAdvice(summary)}</p>}
    </div>
  );
}
