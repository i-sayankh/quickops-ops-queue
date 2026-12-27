import { connection } from "next/server";
import { listAgents } from "@/lib/queue/database";

export async function GET() {
  await connection();
  return Response.json({ agents: listAgents() });
}
