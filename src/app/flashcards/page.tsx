import PageHeader from "@/components/PageHeader";
import DeckList from "@/components/flashcards/DeckList";

export default function FlashcardsPage() {
  return (
    <>
      <PageHeader title="Flashcards" subtitle="Review with spaced repetition: cards come back just before you'd forget them." />
      <DeckList />
    </>
  );
}
