import PageHeader from "@/components/PageHeader";
import NotesView from "@/components/notes/NotesView";

export default function NotesPage() {
  return (
    <>
      <PageHeader title="Notes" subtitle="Templates for your field: lab records, case briefs, essay outlines and more." />
      <NotesView />
    </>
  );
}
