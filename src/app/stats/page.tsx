import PageHeader from "@/components/PageHeader";
import StatsView from "@/components/stats/StatsView";

export default function StatsPage() {
  return (
    <>
      <PageHeader title="Stats" subtitle="Focus time, reviews, practice, attendance and syllabus progress." />
      <StatsView />
    </>
  );
}
