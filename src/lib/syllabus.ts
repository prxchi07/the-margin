/*
  Syllabus: units, each with topics you tick off. Stored inside the subject
  document (PLAN.md §7: always shown together, and small enough to fit).
  All functions return a NEW syllabus instead of changing the old one.
*/

export type Topic = { id: string; title: string; done: boolean };
export type Unit = { id: string; title: string; topics: Topic[] };
export type Syllabus = { units: Unit[] };

export const EMPTY_SYLLABUS: Syllabus = { units: [] };

/** Fraction of topics done, 0–1 (0 when there are no topics). */
export function progress(topics: Topic[]): number {
  if (topics.length === 0) return 0;
  return topics.filter((topic) => topic.done).length / topics.length;
}

/** All topics in all units — flatMap joins the units' topic lists into one list. */
export function allTopics(syllabus: Syllabus): Topic[] {
  return syllabus.units.flatMap((unit) => unit.topics);
}

export function addUnit(syllabus: Syllabus, title: string): Syllabus {
  return { units: [...syllabus.units, { id: crypto.randomUUID(), title: title.trim(), topics: [] }] };
}

export function removeUnit(syllabus: Syllabus, unitId: string): Syllabus {
  return { units: syllabus.units.filter((unit) => unit.id !== unitId) };
}

/** Change one unit with `change`, leave the others as they are. */
function updateUnit(syllabus: Syllabus, unitId: string, change: (unit: Unit) => Unit): Syllabus {
  return { units: syllabus.units.map((unit) => (unit.id === unitId ? change(unit) : unit)) };
}

export function addTopic(syllabus: Syllabus, unitId: string, title: string): Syllabus {
  return updateUnit(syllabus, unitId, (unit) => ({
    ...unit,
    topics: [...unit.topics, { id: crypto.randomUUID(), title: title.trim(), done: false }],
  }));
}

export function toggleTopic(syllabus: Syllabus, unitId: string, topicId: string): Syllabus {
  return updateUnit(syllabus, unitId, (unit) => ({
    ...unit,
    topics: unit.topics.map((topic) => (topic.id === topicId ? { ...topic, done: !topic.done } : topic)),
  }));
}

export function removeTopic(syllabus: Syllabus, unitId: string, topicId: string): Syllabus {
  return updateUnit(syllabus, unitId, (unit) => ({
    ...unit,
    topics: unit.topics.filter((topic) => topic.id !== topicId),
  }));
}
