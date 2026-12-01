import PageHeader from "@/components/PageHeader";
import ReadingsView from "@/components/readings/ReadingsView";

export default function ReadingsPage() {
  return (
    <>
      <PageHeader title="Reading list" subtitle="Books, articles, cases and papers: to read, reading, done." />
      <ReadingsView />
    </>
  );
}
