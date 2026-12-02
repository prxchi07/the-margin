import PageHeader from "@/components/PageHeader";
import ImportShare from "@/components/share/ImportShare";

export default function SharePage() {
  return (
    <>
      <PageHeader title="Import with a code" subtitle="A classmate shared a deck or their timetable? Type the code to get your own copy." />
      <ImportShare />
    </>
  );
}
