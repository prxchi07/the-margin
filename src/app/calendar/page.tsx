import PageHeader from "@/components/PageHeader";
import CalendarView from "@/components/calendar/CalendarView";

export default function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendar" subtitle="Exams, deadlines, holidays and a revision plan built from your syllabus." />
      <CalendarView />
    </>
  );
}
