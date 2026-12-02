import { Suspense } from "react";
import PageEditor from "@/components/pages/PageEditor";

// Dynamic route: /pages/<id>. The id is read inside Suspense (see the subject page).
export default function EditPage({ params }: PageProps<"/pages/[pageId]">) {
  return (
    <Suspense fallback={<p className="text-sm text-text-muted">Opening page…</p>}>
      <PageEditor params={params} />
    </Suspense>
  );
}
