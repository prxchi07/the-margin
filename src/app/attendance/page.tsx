import PageHeader from "@/components/PageHeader";
import AttendanceView from "@/components/attendance/AttendanceView";

export default function AttendancePage() {
  return (
    <>
      <PageHeader title="Attendance" subtitle="Mark today's classes and see where you stand in every subject." />
      <AttendanceView />
    </>
  );
}
