import { remainingQuota } from "@/lib/server/rateLimit";
import { availableProviders } from "@/lib/server/ai/providers";
import { verifyCaller } from "@/lib/server/verifyUser";
import { fail } from "@/lib/server/ai/guard";
import { appCheckPasses } from "@/lib/server/appCheck";

// GET /api/ai/status — which AI providers are set up, and how many requests you have left today.
export async function GET(request: Request) {
  if (!(await appCheckPasses(request))) return fail(403, "This request didn't come from the app.");
  const caller = await verifyCaller(request);
  if (caller === null) return fail(401, "Please sign in again.");
  const providers = availableProviders().map((provider) => ({ id: provider.id, label: provider.label }));
  return Response.json({ providers, remaining: await remainingQuota(caller) });
}
