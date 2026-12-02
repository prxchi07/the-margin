"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { childPages, type Page } from "@/lib/pages";

type PageTreeProps = {
  roots: Page[]; // the pages to start from
  all: Page[]; // every page, to find what's inside each one
};

/** Pages with their sub-pages indented underneath. It calls itself for each level (recursion). */
export default function PageTree({ roots, all }: PageTreeProps) {
  return (
    <ul className="flex flex-col">
      {roots.map((page) => {
        const inside = childPages(all, page.id);
        return (
          <li key={page.id}>
            <Link href={`/pages/${page.id}`} className="flex items-center gap-2 border-b border-rule px-2 py-2 text-sm hover:bg-surface-muted hover:text-accent">
              <FileText size={16} aria-hidden="true" style={{ color: "var(--field-1)" }} />
              <span className="min-w-0 flex-1 truncate">{page.title || "Untitled"}</span>
              <span className="text-xs text-text-muted">{page.updatedAt.slice(0, 10)}</span>
            </Link>
            {inside.length > 0 && (
              <div className="ml-4 border-l border-margin pl-1">
                <PageTree roots={inside} all={all} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
