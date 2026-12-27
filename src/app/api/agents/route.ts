import { listAgents } from "@/lib/queue/database";

export const runtime = "nodejs";

export function GET() {
  return Response.json({ agents: listAgents() });
}
