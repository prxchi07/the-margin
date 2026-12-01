import { Suspense } from "react";
import SubjectView from "@/components/subjects/SubjectView";

// Dynamic route: /subjects/<id>. Like the deck page, the id is read inside Suspense.
export default function SubjectPage({ params }: PageProps<"/subjects/[subjectId]">) {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Loading subject…</p>}>
      <SubjectView params={params} />
    </Suspense>
  );
}
