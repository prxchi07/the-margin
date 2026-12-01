import PageHeader from "@/components/PageHeader";
import FocusTimer from "@/components/focus/FocusTimer";

export default function FocusPage() {
  return (
    <>
      <PageHeader title="Focus" subtitle="Time-boxed study sessions, logged automatically." />
      <FocusTimer />
    </>
  );
}
