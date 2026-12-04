"use client";

import { useState } from "react";
import { usePages, useSemesters, useSubjects } from "@/hooks/useStudyData";
import { childPages, pageText } from "@/lib/pages";
import { nameOf, semesterOf } from "@/lib/semesters";
import { sortSubjects } from "@/lib/subjects";
import EmptyState from "@/components/ui/EmptyState";
import { cardClasses, inputClasses } from "@/components/ui/styles";
import NewPageButton from "./NewPageButton";
import PageTree from "./PageTree";

/** Every page, grouped by subject, with search across all their text. */
export default function PagesView() {
  const { pages, loading } = usePages();
  const { semesters } = useSemesters();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const [search, setSearch] = useState("");
  if (loading) return <p className="text-sm text-text-muted">Loading pages…</p>;

  const query = search.trim().toLowerCase();
  const found = query === "" ? [] : pages.filter((page) => pageText(page).toLowerCase().includes(query));
  const topLevel = childPages(pages, null);
  // A top-level page belongs to its subject's group; deleted subjects fall into "No subject"
  const groups = [
    ...sortSubjects(subjects).map((subject) => ({ id: subject.id, name: semesterOf(subject) === semesters.current ? subject.name : `${subject.name} · ${nameOf(semesters, semesterOf(subject))}`, pages: topLevel.filter((page) => page.subjectId === subject.id) })),
    { id: "none", name: "No subject", pages: topLevel.filter((page) => !subjects.some((subject) => subject.id === page.subjectId)) },
  ].filter((group) => group.pages.length > 0);

  return (
    <div className="flex flex-col gap-5">
      <NewPageButton />
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search all pages" aria-label="Search all pages" className={inputClasses} />
      {query !== "" ? (
        <div className={cardClasses}>{found.length === 0 ? <EmptyState first={false}>No page mentions “{search.trim()}”.</EmptyState> : <PageTree roots={found} all={[]} />}</div>
      ) : groups.length === 0 ? (
        <div className={cardClasses}>
          <EmptyState>Press “New page” and start typing. Add lists, tables, photos and more from the bar at the bottom.</EmptyState>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.id} className={cardClasses}>
            <h2 className="kicker mb-2 border-b border-ink pb-1">{group.name}</h2>
            <PageTree roots={group.pages} all={pages} />
          </section>
        ))
      )}
    </div>
  );
}
