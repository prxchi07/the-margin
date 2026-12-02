import EmptyState from "@/components/ui/EmptyState";
import { formatDueLabel } from "@/lib/dates";

type DayBarsProps = {
  data: { day: string; value: number }[]; // oldest first
  today: string;
  unit: string; // used in the hover text, e.g. "min" or "done"
  format?: (value: number) => string;
};

/*
  A small bar chart made of plain <div>s (no chart library).
  Each bar's height is its value as a percentage of the biggest value.
*/
export default function DayBars({ data, today, unit, format = String }: DayBarsProps) {
  const max = Math.max(1, ...data.map((point) => point.value)); // at least 1, so we never divide by 0
  const total = data.reduce((sum, point) => sum + point.value, 0);
  // Show a few date labels under the chart, not one per bar (they wouldn't fit)
  const labelEvery = Math.ceil(data.length / 7);

  if (total === 0) return <EmptyState first={false}>Nothing in this period yet.</EmptyState>;

  return (
    <div>
      <div className="flex h-32 items-end gap-[2px]" role="img" aria-label={`Bar chart: ${format(total)} ${unit} in total`}>
        {data.map((point) => (
          <div key={point.day} className="group relative flex h-full flex-1 items-end">
            <div
              className={`w-full rounded-t-sm ${point.day === today ? "bg-accent" : "bg-accent/60"}`}
              style={{ height: `${(point.value / max) * 100}%`, minHeight: point.value > 0 ? 2 : 0 }}
              title={`${formatDueLabel(point.day, today)}: ${format(point.value)} ${unit}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-text-muted">
        {data.map((point, index) => (
          <span key={point.day} className="flex-1 truncate text-center">
            {index % labelEvery === 0 || point.day === today ? point.day.slice(8) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
