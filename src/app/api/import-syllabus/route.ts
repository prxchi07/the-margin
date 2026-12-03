import { corsPreflight, withCors } from "@/lib/server/cors";
import { quotaMessage, takeDailyQuota } from "@/lib/server/rateLimit";
import { authorizeAi, fail } from "@/lib/server/ai/guard";
import { AiError } from "@/lib/server/ai/providers";
import { extractSyllabus } from "@/lib/server/ai/syllabus";
import { readUpload } from "@/lib/server/ai/upload";
import { cleanExtraction } from "@/lib/syllabusImport";

/*
  POST /api/import-syllabus — our own small API ("Route Handler").
  Runs ONLY on the server, which is why the AI keys are safe here.

  Order of checks (cheapest first, so bad requests never reach the paid AI):
    1. Is AI set up? From the app? Who is calling?  2. Is the file OK?
    3. Under today's limit?  4. Ask the AI  5. Clean the answer
*/
// Uploads may come straight here from the short address (no 60-second cut-off there): see lib/server/cors.ts
export const OPTIONS = corsPreflight;
export const POST = withCors(handle);

async function handle(request: Request): Promise<Response> {
  const caller = await authorizeAi(request);
  if (caller instanceof Response) return caller;

  const upload = await readUpload(request);
  if (upload instanceof Response) return upload;

  // Only count requests that would actually reach the AI
  const quota = await takeDailyQuota(caller);
  if (!quota.allowed) return fail(429, quotaMessage(caller)); // 429 = too many requests

  try {
    const raw = await extractSyllabus(upload.content, upload.provider);
    return Response.json({ subjects: cleanExtraction(raw), remaining: quota.remaining });
  } catch (error) {
    if (error instanceof AiError) return fail(502, error.message); // 502 = the service we depend on failed
    console.error("Import failed:", error);
    return fail(500, "Something went wrong. Try again.");
  }
}
