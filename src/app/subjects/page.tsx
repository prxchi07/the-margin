import PageHeader from "@/components/PageHeader";
import SubjectList from "@/components/subjects/SubjectList";

export default function SubjectsPage() {
  return (
    <>
      <PageHeader title="Subjects" subtitle="Syllabus progress, attendance and exams for each subject." />
      <SubjectList />
    </>
  );
}
