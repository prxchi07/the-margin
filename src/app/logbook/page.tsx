import PageHeader from "@/components/PageHeader";
import LogbookView from "@/components/logbook/LogbookView";

export default function LogbookPage() {
  return (
    <>
      <PageHeader title="Logbook" subtitle="Postings, lab sessions and visits, with hours." />
      <LogbookView />
    </>
  );
}
