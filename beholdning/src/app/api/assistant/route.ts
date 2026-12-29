import { handleAssistant } from "@/lib/assistant";
import { json, requireOwner } from "@/lib/owner";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as { message?: string } | null;
  try {
    const reply = await handleAssistant(owner, body?.message ?? "");
    return json({ reply });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kunne ikke oppdatere." }, 400);
  }
}
