"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAttendanceRecords, useProfile, useSemesters, useSubjects, useTimetable } from "@/hooks/useStudyData";
import { useAttendanceActions } from "@/hooks/useAttendanceActions";
import { useToday } from "@/hooks/useToday";
import { effectiveRule, summarize } from "@/lib/attendance";
import { allTopics, progress } from "@/lib/syllabus";
import { nameOf, semesterOf } from "@/lib/semesters";
import { formatDaysLeft, nextExam } from "@/lib/subjects";
import PageHeader from "@/components/PageHeader";
import SubjectPages from "./SubjectPages";
import SyllabusImport from "./SyllabusImport";
import SyllabusEditor from "./SyllabusEditor";
import SubjectAttendance from "./SubjectAttendance";
import SubjectDetails from "./SubjectDetails";

type Tab = "syllabus" | "pages" | "attendance" | "details";
const tabs: { id: Tab; label: string }[] = [
  { id: "syllabus", label: "Syllabus" },
  { id: "pages", label: "Pages & files" },
  { id: "attendance", label: "Attendance" },
  { id: "details", label: "Details" },
];

export default function SubjectView({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = use(params); // the id from the URL (see the flashcards deck page)
  const router = useRouter();
  const { subjects, allSubjects, loading, addSubject, updateSubject } = useSubjects();
  const { semesters } = useSemesters();
  const { records, loading: recordsLoading } = useAttendanceRecords();
  const { slots } = useTimetable();
  const { profile, loading: profileLoading } = useProfile();
  const { markAttendance, deleteRecord, deleteSubject } = useAttendanceActions();
  const today = useToday();
  const [tab, setTab] = useState<Tab>(useSearchParams().get("tab") === "pages" ? "pages" : "syllabus");

  if (today === null || loading || recordsLoading || profileLoading) {
    return <p className="text-sm text-text-muted">Loading subject…</p>;
  }

  const subject = allSubjects.find((s) => s.id === subjectId); // any semester: old subjects stay readable
  if (!subject) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-sm">
        <p>This subject doesn&apos;t exist (it may have been deleted).</p>
        <Link href="/subjects" className="mt-2 inline-block text-accent">
          Back to subjects
        </Link>
      </div>
    );
  }

  const summary = summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule));
  const topics = allTopics(subject.syllabus);
  const exam = nextExam(subject, today);
  const subjectRecords = records.filter((r) => r.subjectId === subject.id);

  const stats = [
    { label: "Syllabus", value: topics.length === 0 ? "–" : `${Math.round(progress(topics) * 100)}%` },
    { label: "Attendance", value: summary.percent === null ? "–" : `${Math.floor(summary.percent)}%` },
    { label: exam ? exam.label : "Next exam", value: exam ? formatDaysLeft(exam.daysLeft) : "–" },
  ];

  return (
    <>
      <Link href="/subjects" className="mb-2 inline-block text-sm text-text-muted hover:text-text">
        ← All subjects
      </Link>
      {semesterOf(subject) !== semesters.current && (
        <p className="mb-3 rounded-control bg-surface-muted px-3 py-2 text-sm">From <strong>{nameOf(semesters, semesterOf(subject))}</strong>, an earlier semester. <Link href="/semesters" className="text-accent">See your semesters</Link></p>
      )}
      <PageHeader
        title={subject.name}
        subtitle={[subject.code, subject.credits !== null ? `${subject.credits} credits` : "", subject.faculty].filter(Boolean).join(" · ") || undefined}
      />

      <div className="mb-5 grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-control bg-surface-muted p-3">
            <p className="truncate text-xs text-text-muted">{stat.label}</p>
            <p className="mt-0.5 font-display text-3xl leading-none">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex gap-2 border-b border-border" role="tablist" aria-label="Subject sections">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${
              tab === id ? "border-accent font-medium text-text" : "border-transparent text-text-muted hover:text-text"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "syllabus" && (
        <>
          <SyllabusImport key={subject.id} subjects={subjects} addSubject={addSubject} updateSubject={updateSubject} into={subject} />
          <SyllabusEditor syllabus={subject.syllabus} onChange={(syllabus) => updateSubject(subject.id, { syllabus })} />
        </>
      )}
      {tab === "pages" && <SubjectPages subjectId={subject.id} />}
      {tab === "attendance" && (
        <SubjectAttendance
          subjectId={subject.id}
          summary={summary}
          records={subjectRecords}
          today={today}
          onMark={(record) => markAttendance(record, null)}
          onDelete={deleteRecord}
        />
      )}
      {tab === "details" && (
        <SubjectDetails
          subject={subject}
          profileRule={profile.attendanceRule}
          today={today}
          onUpdate={(changes) => updateSubject(subject.id, changes)}
          onDelete={async () => {
            await deleteSubject(subject, records, slots);
            router.push("/subjects");
          }}
        />
      )}
    </>
  );
}
