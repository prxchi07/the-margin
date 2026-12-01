import PageHeader from "@/components/PageHeader";
import AssistantView from "@/components/assistant/AssistantView";

export default function AssistantPage() {
  return (
    <>
      <PageHeader title="AI assistant" subtitle="Answers from your own syllabus and notes, with sources." />
      <AssistantView />
    </>
  );
}
