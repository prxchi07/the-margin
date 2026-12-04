import PageHeader from "@/components/PageHeader";
import SemestersView from "@/components/semesters/SemestersView";

export default function SemestersPage() {
  return (
    <>
      <PageHeader title="Semesters" subtitle="Start the next one when this one ends. Earlier semesters are kept here." />
      <SemestersView />
    </>
  );
}
