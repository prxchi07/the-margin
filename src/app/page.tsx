import PageHeader from "@/components/PageHeader";

// Placeholder dashboard. It fills in with real data once tasks,
// focus sessions and flashcards exist (later in Phase 1).
const placeholderStats = [
  { label: "Tasks due today", value: "—" },
  { label: "Focus time today", value: "—" },
  { label: "Cards due", value: "—" },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your day at a glance." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {placeholderStats.map((stat) => (
          <div key={stat.label} className="rounded-control bg-surface-muted p-4">
            <p className="text-sm text-text-muted">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>
    </>
  );
}
