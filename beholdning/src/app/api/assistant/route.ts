import { chatAssistant, type AskContext, type ChatTurn } from "@/lib/assistant";
import { json, requireOwner } from "@/lib/owner";

export const runtime = "nodejs";

function contextOf(value: unknown): AskContext | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const title = typeof row.title === "string" ? row.title.slice(0, 240) : "";
  if (!title) return null;
  return {
    kind: typeof row.kind === "string" ? row.kind.slice(0, 40) : "sak",
    title,
    detail: typeof row.detail === "string" ? row.detail.slice(0, 800) : "",
    symbol: typeof row.symbol === "string" ? row.symbol.slice(0, 20) : undefined,
  };
}

function historyOf(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-12).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if ((row.role !== "you" && row.role !== "app") || typeof row.text !== "string") return [];
    return [{ role: row.role, text: row.text.slice(0, 2000) }];
  });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as {
    message?: string;
    history?: unknown;
    context?: unknown;
  } | null;
  try {
    const reply = await chatAssistant(owner, {
      message: body?.message ?? "",
      history: historyOf(body?.history),
      context: contextOf(body?.context),
    });
    return json({ reply });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kunne ikke svare." }, 400);
  }
}
