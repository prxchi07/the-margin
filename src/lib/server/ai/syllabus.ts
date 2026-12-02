import "server-only";
import type { UploadContent } from "./upload";
import { uploadMessage } from "./upload";
import { AiError, getProvider, parseJsonAnswer } from "./providers";

/*
  Syllabus import: send a PDF, photo or Word document's text to the AI and get back subjects,
  units and topics as JSON. The caller cleans the answer (cleanExtraction)
  before anything reaches the browser.
*/

const SYLLABUS_PROMPT = `You read university syllabus documents (PDFs or photos) and extract them as JSON.

Return ONLY JSON with exactly this shape:
{
  "subjects": [
    {
      "name": "Database Management Systems",
      "code": "CSE204",
      "credits": 4,
      "units": [
        { "title": "Unit 1: Introduction", "topics": ["Data models", "ER diagrams"] }
      ]
    }
  ]
}

Rules:
- One entry per subject/course in the document. A document may contain one or many.
- "name": the course or subject title as printed, not the university, degree or department. Use "" if no title is printed; never guess one.
- "code": the course code exactly as printed, or "" if there is none.
- "credits": a number, or null if not printed. Never guess.
- "units": the modules/units/chapters in order. Use the heading as "title" (e.g. "Module II: Normalization").
- "topics": short topic names (a few words each) taken from that unit's content. Split long comma-separated
  lists into separate topics. Do not add topics that are not in the document.
- Ignore everything that is not course content: evaluation schemes, marks, reference books, lab lists,
  course outcomes, page headers.
- If the image is not a syllabus or is unreadable, return {"subjects": []}.`;

// A realistic answer for testing the whole flow on the emulators without a key or quota.
const SAMPLE_ANSWER = {
  subjects: [
    {
      name: "Database Management Systems",
      code: "CSE204",
      credits: 4,
      units: [
        { title: "Module I: Introduction", topics: ["Data models", "Three-schema architecture", "ER diagrams"] },
        { title: "Module II: Relational model", topics: ["Relational algebra", "SQL queries", "Joins"] },
        { title: "Module III: Normalization", topics: ["Functional dependencies", "1NF, 2NF, 3NF", "BCNF"] },
      ],
    },
    {
      name: "Operating Systems",
      code: "CSE206",
      credits: "3", // deliberately a string: the cleaning step should turn it into a number
      units: [{ title: "", topics: ["Processes and threads", "CPU scheduling", "  ", "Deadlocks"] }],
    },
  ],
};

/** Send the file to the AI and return its parsed JSON answer (NOT yet cleaned — the caller does that). */
export async function extractSyllabus(content: UploadContent, providerId?: unknown): Promise<unknown> {
  const provider = getProvider(providerId);
  if (provider === null) throw new AiError("AI isn't set up yet (no API key on the server).");
  const text = await provider.generate({
    system: SYLLABUS_PROMPT,
    ...uploadMessage(content, "syllabus"), // a file (PDF/photo) or the text of a Word document
    json: true,
    sampleAnswer: JSON.stringify(SAMPLE_ANSWER),
  });
  return parseJsonAnswer(text);
}
