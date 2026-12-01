import PageHeader from "@/components/PageHeader";
import MoreList from "@/components/more/MoreList";

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" subtitle="Every page, including tools your field doesn't show in the sidebar." />
      <MoreList />
    </>
  );
}
