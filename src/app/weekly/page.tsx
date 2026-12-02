import PageHeader from "@/components/PageHeader";
import WeeklyView from "@/components/weekly/WeeklyView";

export default function WeeklyPage() {
  return (
    <>
      <PageHeader title="Weekend edition" kicker="The Margin · weekly" subtitle="Your week in one page: focus, tasks, reviews and attendance." />
      <WeeklyView />
    </>
  );
}
