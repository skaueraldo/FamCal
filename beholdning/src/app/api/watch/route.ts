import { json, requireOwner } from "@/lib/owner";
import { addWatch, createList, deleteList, removeWatch, renameList } from "@/lib/portfolio";
import { getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    listId?: string;
    name?: string;
    symbol?: string;
  } | null;
  try {
    if (body?.action === "create") {
      const id = await createList(owner, body.name ?? "");
      return json({ id });
    }
    if (body?.action === "rename" && body.listId) {
      await renameList(owner, body.listId, body.name ?? "");
      return json({ ok: true });
    }
    if (body?.action === "delete" && body.listId) {
      await deleteList(owner, body.listId);
      return json({ ok: true });
    }
    if (body?.action === "add" && body.listId) {
      const symbol = normalizeSymbol(body.symbol ?? "");
      if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
      const quote = await getQuote(symbol);
      await addWatch(owner, body.listId, symbol, body.name?.trim() || quote.name);
      return json({ ok: true });
    }
    if (body?.action === "remove" && body.listId) {
      const symbol = normalizeSymbol(body.symbol ?? "");
      if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
      await removeWatch(owner, body.listId, symbol);
      return json({ ok: true });
    }
    return json({ error: "Ukjent handling." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Handlingen feilet." }, 400);
  }
}
