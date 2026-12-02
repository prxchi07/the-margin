import { sweepDemos } from "@/lib/server/demoSweep";
import { connection } from "next/server";

/*
  GET /api/version → { id }: which build the server is running. Open pages
  compare it with their own build to notice an update (see UpdateWatcher).
*/
export async function GET() {
  await connection(); // answer fresh every time; never a copy saved at build time
  await sweepDemos(); // also the moment to tidy up finished demos (it limits itself, and never throws)
  return Response.json({ id: process.env.NEXT_PUBLIC_BUILD_ID ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
