import { runAssignment } from "@/lib/queue/database";

export const runtime = "nodejs";

export function POST() {
  return Response.json({ summary: runAssignment() });
}
