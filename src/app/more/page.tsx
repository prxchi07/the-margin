import PageHeader from "@/components/PageHeader";
import MoreList from "@/components/more/MoreList";

export default function MorePage() {
  return (
    <>
      <PageHeader title="All pages" subtitle="Every page, including tools your field doesn't show as tabs." />
      <MoreList />
    </>
  );
}
