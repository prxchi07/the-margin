"use client";

import PageHeader from "@/components/PageHeader";
import { useLook } from "@/hooks/useLook";
import BoardView from "./BoardView";

// The board's title depends on your field ("Projects", "Moots", "Essays"…),
// which is only known in the browser after your profile loads.
export default function BoardPage() {
  const boardName = useLook().field.trackerLabel;
  return (
    <>
      <PageHeader title={boardName} subtitle="Move cards from To do → Doing → Done." />
      <BoardView boardName={boardName} />
    </>
  );
}
