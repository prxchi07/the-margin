import "server-only";
import type { UploadContent } from "./upload";
import { uploadMessage } from "./upload";
import { AiError, getProvider, parseJsonAnswer } from "./providers";

/*
  Timetable import: read a timetable photo or PDF and return its classes as
  JSON. The caller cleans the answer (cleanTimetable) before using it.
*/

const TIMETABLE_PROMPT = `You read university class timetables (photos or PDFs) and extract every class as JSON.

Return ONLY JSON with exactly this shape:
{ "slots": [ { "day": "Monday", "start": "09:00", "end": "10:00", "subject": "Database Management Systems", "code": "CSE204", "type": "lecture", "room": "E-301" } ] }

Rules:
- One entry per class per day. If a class spans two periods, use one entry from the first start to the last end.
- "day": the weekday name. "start"/"end": 24-hour "HH:MM".
- "subject": the subject name as printed (expand obvious abbreviations only if the full name is printed elsewhere on the page). "code": "" if none.
- "type": "lecture", "lab" (also practicals) or "tutorial".
- "room": as printed, or "".
- Skip breaks, lunch, free periods and empty cells.
- If the image isn't a timetable or is unreadable, return {"slots": []}.`;

const SAMPLE_ANSWER = {
  slots: [
    { day: "Monday", start: "09:00", end: "10:00", subject: "Database Management Systems", code: "CSE204", type: "Lecture", room: "E-301" },
    { day: "Monday", start: "2 PM", end: "4 PM", subject: "Operating Systems Lab", code: "CSE206", type: "Practical", room: "Lab 3" },
    { day: "Wed", start: "10:00", end: "11:00", subject: "Data Structures", code: "CSE202", type: "lecture", room: "" },
    { day: "Funday", start: "9", end: "10", subject: "Broken row" }, // the cleaner should drop this
  ],
};

export async function extractTimetable(content: UploadContent, providerId?: unknown): Promise<unknown> {
  const provider = getProvider(providerId);
  if (provider === null) throw new AiError("AI isn't set up yet (no API key on the server).");
  const text = await provider.generate({
    system: TIMETABLE_PROMPT,
    ...uploadMessage(content, "timetable"), // a file (PDF/photo) or the text of a Word document
    json: true,
    sampleAnswer: JSON.stringify(SAMPLE_ANSWER),
  });
  return parseJsonAnswer(text);
}
