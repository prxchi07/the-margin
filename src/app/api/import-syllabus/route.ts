import { verifyUser } from "@/lib/server/verifyUser";
import { takeDailyQuota } from "@/lib/server/rateLimit";
import { AiError, extractSyllabus, isAiConfigured } from "@/lib/server/gemini";
import { IMPORT_FILE_TYPES, IMPORT_MAX_BYTES, cleanExtraction } from "@/lib/syllabusImport";

/*
  POST /api/import-syllabus — our own small API ("Route Handler").
  Runs ONLY on the server, which is why the Gemini key is safe here.

  Order of checks (cheapest first, so bad requests never reach the paid AI):
    1. Is AI set up?  2. Who is calling?  3. Under today's limit?
    4. Is the file OK?  5. Ask Gemini  6. Clean the answer
*/

// Small helper: a JSON error response with an HTTP status code
function fail(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  if (!isAiConfigured()) return fail(503, "AI import isn't set up yet.");

  const uid = await verifyUser(request);
  if (uid === null) return fail(401, "Please sign in again."); // 401 = not authenticated

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail(400, "No file was sent."); // 400 = bad request
  }
  const file = formData.get("file");
  if (!(file instanceof File)) return fail(400, "No file was sent.");
  if (!IMPORT_FILE_TYPES.includes(file.type)) return fail(415, "Upload a PDF or a photo (JPG, PNG, WebP, HEIC)."); // 415 = unsupported type
  if (file.size === 0) return fail(400, "That file is empty.");
  if (file.size > IMPORT_MAX_BYTES) return fail(413, "That file is too big (10 MB max)."); // 413 = too large

  // Only count requests that would actually reach the AI
  const quota = takeDailyQuota(uid);
  if (!quota.allowed) return fail(429, "You've reached today's AI import limit. Try again tomorrow."); // 429 = too many requests

  try {
    // The AI needs the file as base64 text (binary bytes written with letters and digits)
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const raw = await extractSyllabus({ base64, mimeType: file.type });
    const subjects = cleanExtraction(raw);
    return Response.json({ subjects, remaining: quota.remaining });
  } catch (error) {
    if (error instanceof AiError) return fail(502, error.message); // 502 = the service we depend on failed
    console.error("Import failed:", error);
    return fail(500, "Something went wrong. Try again.");
  }
}
