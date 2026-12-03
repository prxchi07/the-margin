import { corsPreflight, withCors } from "@/lib/server/cors";
import { quotaMessage, takeDailyQuota } from "@/lib/server/rateLimit";
import { authorizeAi, fail } from "@/lib/server/ai/guard";
import { AiError } from "@/lib/server/ai/providers";
import { extractTimetable } from "@/lib/server/ai/timetable";
import { readUpload } from "@/lib/server/ai/upload";
import { cleanTimetable } from "@/lib/timetableImport";

// POST /api/import-timetable — same checks as the syllabus import, then the timetable prompt.
// Uploads may come straight here from the short address (no 60-second cut-off there): see lib/server/cors.ts
export const OPTIONS = corsPreflight;
export const POST = withCors(handle);

async function handle(request: Request): Promise<Response> {
  const caller = await authorizeAi(request);
  if (caller instanceof Response) return caller;

  const upload = await readUpload(request);
  if (upload instanceof Response) return upload;

  const quota = await takeDailyQuota(caller);
  if (!quota.allowed) return fail(429, quotaMessage(caller));

  try {
    const raw = await extractTimetable(upload.content, upload.provider);
    return Response.json({ slots: cleanTimetable(raw), remaining: quota.remaining });
  } catch (error) {
    if (error instanceof AiError) return fail(502, error.message);
    console.error("Timetable import failed:", error);
    return fail(500, "Something went wrong. Try again.");
  }
}
