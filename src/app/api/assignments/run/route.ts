import { runAssignment } from "@/lib/queue/database";

export function POST() {
  return Response.json({ summary: runAssignment() });
}
