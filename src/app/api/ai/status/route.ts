import { remainingQuota } from "@/lib/server/rateLimit";
import { availableProviders } from "@/lib/server/ai/providers";
import { verifyUser } from "@/lib/server/verifyUser";
import { fail } from "@/lib/server/ai/guard";

// GET /api/ai/status — which AI providers are set up, and how many requests you have left today.
export async function GET(request: Request) {
  const uid = await verifyUser(request);
  if (uid === null) return fail(401, "Please sign in again.");
  const providers = availableProviders().map((provider) => ({ id: provider.id, label: provider.label }));
  return Response.json({ providers, remaining: remainingQuota(uid) });
}
