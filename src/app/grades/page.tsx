import PageHeader from "@/components/PageHeader";
import GradesView from "@/components/grades/GradesView";

export default function GradesPage() {
  return (
    <>
      <PageHeader title="Grades" subtitle="Marks so far, projected SGPA and CGPA, and what you need in the end-term." />
      <GradesView />
    </>
  );
}
