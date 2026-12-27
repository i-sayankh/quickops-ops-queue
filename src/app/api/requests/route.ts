import { connection } from "next/server";
import { createRequest, listRequests } from "@/lib/queue/database";
import { validateNewRequest } from "@/lib/queue/validation";

export async function GET() {
  await connection();
  return Response.json({ requests: listRequests() });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const result = validateNewRequest(body);
  if (!result.success) {
    return Response.json(
      { error: "Request details are invalid.", fields: result.errors },
      { status: 422 },
    );
  }

  const created = createRequest(result.data);
  return Response.json({ request: created }, { status: 201 });
}
