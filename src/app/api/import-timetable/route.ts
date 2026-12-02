import { takeDailyQuota } from "@/lib/server/rateLimit";
import { authorizeAi, fail } from "@/lib/server/ai/guard";
import { AiError } from "@/lib/server/ai/providers";
import { extractTimetable } from "@/lib/server/ai/timetable";
import { readUpload } from "@/lib/server/ai/upload";
import { cleanTimetable } from "@/lib/timetableImport";

// POST /api/import-timetable — same checks as the syllabus import, then the timetable prompt.
export async function POST(request: Request) {
  const uid = await authorizeAi(request);
  if (uid instanceof Response) return uid;

  const upload = await readUpload(request);
  if (upload instanceof Response) return upload;

  const quota = await takeDailyQuota(uid);
  if (!quota.allowed) return fail(429, "You've reached today's AI limit. Try again tomorrow.");

  try {
    const raw = await extractTimetable(upload.content, upload.provider);
    return Response.json({ slots: cleanTimetable(raw), remaining: quota.remaining });
  } catch (error) {
    if (error instanceof AiError) return fail(502, error.message);
    console.error("Timetable import failed:", error);
    return fail(500, "Something went wrong. Try again.");
  }
}
