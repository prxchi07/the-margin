import "server-only";

/*
  Calls Google's Gemini API with plain fetch (no SDK package needed).

  The API key is read from GEMINI_API_KEY — no NEXT_PUBLIC_ prefix, so Next.js
  never puts it in browser code. The model name is a setting too, because
  Google renames models every few months.
*/

const API_KEY = process.env.GEMINI_API_KEY ?? "";
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

export function isAiConfigured(): boolean {
  // In emulator testing without a key we return a sample answer instead (see below)
  return API_KEY !== "" || USE_EMULATORS;
}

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

export class AiError extends Error {}

/** Send the file to Gemini and return its parsed JSON answer (NOT yet cleaned — the caller does that). */
export async function extractSyllabus(file: { base64: string; mimeType: string }): Promise<unknown> {
  if (API_KEY === "" && USE_EMULATORS) return SAMPLE_ANSWER;
  if (API_KEY === "") throw new AiError("AI import isn't set up yet (missing GEMINI_API_KEY).");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ inlineData: { mimeType: file.mimeType, data: file.base64 } }, { text: SYLLABUS_PROMPT }],
          },
        ],
        // Ask for JSON only. We still validate the answer ourselves afterwards.
        generationConfig: { responseMimeType: "application/json", temperature: 0 },
      }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    // Log the details on the server (they can include Google's reason), show a simple message to the user
    console.error("Gemini error", response.status, await response.text());
    if (response.status === 429) throw new AiError("The AI is busy or out of free quota. Try again in a minute.");
    // 500/503 = Google's side is overloaded or down — not the user's file
    if (response.status >= 500) throw new AiError("Google's AI is overloaded right now. Try again in a minute.");
    throw new AiError("The AI couldn't read this file. Try a clearer PDF or photo.");
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("The AI's answer wasn't readable. Try again.");
  }
}
