import { appCheckPasses } from "@/lib/server/appCheck";
import { fail, readJsonBody } from "@/lib/server/ai/guard";
import { recordVisit } from "@/lib/server/demoSweep";
import { verifyCaller } from "@/lib/server/verifyUser";

/*
  POST /api/demo { event: "seen" | "end" } — a demo page saying "still here" or
  "closing". Only for guests, and only about themselves (the uid is from the token).
*/
export async function POST(request: Request) {
  if (!(await appCheckPasses(request))) return fail(403, "This request didn't come from the app.");
  const caller = await verifyCaller(request);
  if (caller === null) return fail(401, "Please sign in again.");
  if (!caller.isGuest) return fail(403, "Only for demo accounts.");
  const event = (await readJsonBody(request))?.event;
  if (event !== "seen" && event !== "end") return fail(400, "Unknown event.");
  try {
    await recordVisit(caller.uid, event);
  } catch (error) {
    console.warn("Demo visit not recorded:", error);
  }
  return new Response(null, { status: 204 });
}
