import { json, requireOwner } from "@/lib/owner";
import { moveCash } from "@/lib/portfolio";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as { kind?: string; amount?: number } | null;
  const kind = body?.kind === "withdraw" ? "withdraw" : body?.kind === "deposit" ? "deposit" : null;
  if (!kind) return json({ error: "Ugyldig overføring." }, 400);
  try {
    await moveCash(owner, kind, Number(body?.amount));
    return json({ ok: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Overføringen feilet." }, 400);
  }
}
