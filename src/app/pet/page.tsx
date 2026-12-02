import PageHeader from "@/components/PageHeader";
import PetView from "@/components/pet/PetView";

export default function PetPage() {
  return (
    <>
      <PageHeader title="Pet" subtitle="A small companion who studies when you do." />
      <PetView />
    </>
  );
}
