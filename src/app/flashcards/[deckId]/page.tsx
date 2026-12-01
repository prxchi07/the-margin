import { Suspense } from "react";
import DeckView from "@/components/flashcards/DeckView";

// [deckId] in the folder name makes this a dynamic route: /flashcards/<any id>.
// The id isn't known at build time, so Next.js requires a Suspense boundary
// around whatever reads it; the fallback shows for a split second.
export default function DeckPage({ params }: PageProps<"/flashcards/[deckId]">) {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading deck…</p>}>
      <DeckView params={params} />
    </Suspense>
  );
}
