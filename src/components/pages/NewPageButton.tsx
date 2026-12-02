"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useLook } from "@/hooks/useLook";
import { usePages } from "@/hooks/useStudyData";
import { startersFor, type PageStarter } from "@/config/pageStarters";
import { createPage } from "@/lib/pages";
import { primaryButton, secondaryButton } from "@/components/ui/styles";

type NewPageButtonProps = { subjectId?: string | null; parentId?: string | null; label?: string };

/** "New page" opens a blank page straight away; the small list beside it starts from a ready-made layout. */
export default function NewPageButton({ subjectId = null, parentId = null, label = "New page" }: NewPageButtonProps) {
  const router = useRouter();
  const { addPage } = usePages();
  const { field } = useLook();
  const [choosing, setChoosing] = useState(false);

  function create(starter?: PageStarter) {
    const page = createPage({ title: starter?.title, blocks: starter?.blocks(), subjectId, parentId });
    addPage(page);
    router.push(`/pages/${page.id}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => create()} className={`${primaryButton} flex items-center gap-1.5`}>
        <Plus size={16} aria-hidden="true" /> {label}
      </button>
      <button type="button" onClick={() => setChoosing(!choosing)} aria-expanded={choosing} className={secondaryButton}>
        Start from…
      </button>
      {choosing &&
        startersFor(field.noteTemplates, field.logKinds).map((starter) => (
          <button key={starter.id} type="button" onClick={() => create(starter)} className="rounded-full border border-border px-3 py-1 text-sm hover:border-accent hover:text-accent">
            {starter.id}
          </button>
        ))}
    </div>
  );
}
