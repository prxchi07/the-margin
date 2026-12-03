/*
  Every Firestore collection that belongs to a user (users/{uid}/…).
  Used by "Download my data" so the export never silently misses one.
  If you add a collection, add it here too.
*/
export const USER_COLLECTIONS = [
  "settings", "tasks", "focusSessions", "decks", "cards", "reviewDays", "subjects", "timetable", "attendance",
  "notes", "pages", "moods", "practice", "board", "readings", "logbook", "trash", "chats", "usage",
] as const;
