import PageHeader from "@/components/PageHeader";

export default function TasksPage() {
  return (
    <>
      <PageHeader title="Tasks" subtitle="Plan what to do and when." />
      <div className="rounded-card border border-border bg-surface p-6 text-sm text-text-muted">
        Coming next in Phase 1.
      </div>
    </>
  );
}
