import PageHeader from "@/components/PageHeader";
import MoodView from "@/components/mood/MoodView";

export default function MoodPage() {
  return (
    <>
      <PageHeader title="Mood" subtitle="One tap a day. Only you can see it." />
      <MoodView />
    </>
  );
}
