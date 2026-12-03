import PageHeader from "@/components/PageHeader";
import TrashView from "@/components/trash/TrashView";

export default function TrashPage() {
  return (
    <>
      <PageHeader title="Trash" subtitle="Deleted something by mistake? Get it back here." />
      <TrashView />
    </>
  );
}
