import type { SourceDoc } from "@/lib/retrieval";
import type { Subject } from "@/lib/subjects";
import type { Note, Reading } from "@/lib/blocks";
import { noteText } from "@/lib/blocks";
import { pageText, type Page } from "@/lib/pages";
import { allTopics, progress } from "@/lib/syllabus";

/*
  Turns your saved data into plain-text "documents" the assistant can search.
  Each has a readable title, shown as the source under an answer
  ("DBMS · Unit 2: Normalization").
*/
export function buildStudyDocs(subjects: Subject[], notes: Note[], readings: Reading[], today: string, pages: Page[] = []): SourceDoc[] {
  const docs: SourceDoc[] = [];
  const nameOf = (id: string | null) => subjects.find((subject) => subject.id === id)?.name ?? "";

  for (const subject of subjects) {
    const topics = allTopics(subject.syllabus);
    const upcomingExams = subject.examDates.filter((exam) => exam.date >= today).map((exam) => `${exam.label} on ${exam.date}`);
    // One overview per subject: helps with "what should I revise?" and exam planning
    docs.push({
      id: `subject:${subject.id}`,
      title: `${subject.name} · overview`,
      text: [
        `Subject: ${subject.name}${subject.code ? ` (${subject.code})` : ""}`,
        subject.credits !== null ? `Credits: ${subject.credits}` : "",
        `Syllabus progress: ${Math.round(progress(topics) * 100)}% of ${topics.length} topics done`,
        upcomingExams.length > 0 ? `Upcoming exams: ${upcomingExams.join("; ")}` : "No exam dates added",
        `Attendance: ${subject.attended} of ${subject.totalClasses} classes`,
      ]
        .filter(Boolean)
        .join("\n"),
    });
    // One document per unit, listing its topics and whether each is done
    for (const unit of subject.syllabus.units) {
      docs.push({
        id: `unit:${subject.id}:${unit.id}`,
        title: `${subject.name} · ${unit.title}`,
        text: unit.topics.map((topic) => `- ${topic.title}${topic.done ? " (done)" : " (not done yet)"}`).join("\n"),
      });
    }
  }

  for (const note of notes) {
    const subject = nameOf(note.subjectId);
    docs.push({ id: `note:${note.id}`, title: `Note: ${note.title || "Untitled"}${subject ? ` (${subject})` : ""}`, text: noteText(note) });
  }

  for (const page of pages) {
    const subject = nameOf(page.subjectId);
    docs.push({ id: `page:${page.id}`, title: `Page: ${page.title || "Untitled"}${subject ? ` (${subject})` : ""}`, text: pageText(page) });
  }

  for (const reading of readings) {
    docs.push({
      id: `reading:${reading.id}`,
      title: `Reading: ${reading.title}`,
      text: [reading.title, reading.author, reading.notes].filter(Boolean).join("\n"),
    });
  }
  return docs;
}

/** The text of one syllabus unit, for generating flashcards from it. */
export function unitText(subject: Subject, unitId: string): string {
  const unit = subject.syllabus.units.find((u) => u.id === unitId);
  if (!unit) return "";
  return `${subject.name} — ${unit.title}\nTopics:\n${unit.topics.map((topic) => `- ${topic.title}`).join("\n")}`;
}

/** Where a source should link to: "unit:SUBJECT:UNIT" → that subject's page, "note:ID" → notes… */
export function sourceHref(docId: string): string {
  const [kind, id] = docId.split(":");
  if (kind === "subject" || kind === "unit") return `/subjects/${id}`;
  if (kind === "note") return `/notes?open=${id}`;
  if (kind === "page") return `/pages/${id}`;
  if (kind === "reading") return "/readings";
  return "/";
}
