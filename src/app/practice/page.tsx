import PageHeader from "@/components/PageHeader";
import PracticeView from "@/components/practice/PracticeView";

export default function PracticePage() {
  return (
    <>
      <PageHeader title="Practice" subtitle="Log problems, MCQs or numericals and watch the streak grow." />
      <PracticeView />
    </>
  );
}
