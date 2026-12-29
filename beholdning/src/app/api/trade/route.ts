import { json, requireOwner } from "@/lib/owner";
import { trade } from "@/lib/portfolio";
import { getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as {
    side?: string;
    symbol?: string;
    name?: string;
    quantity?: number;
    price?: number;
  } | null;
  const symbol = normalizeSymbol(body?.symbol ?? "");
  const side = body?.side === "sell" ? "sell" : body?.side === "buy" ? "buy" : null;
  const quantity = Number(body?.quantity);
  if (!symbol || !side) return json({ error: "Ugyldig ordre." }, 400);
  try {
    const quote = await getQuote(symbol);
    await trade(owner, {
      side,
      symbol,
      name: body?.name?.trim() || quote.name,
      quantity,
      price: body?.price != null ? Number(body.price) : undefined,
    });
    return json({ ok: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Ordren feilet." }, 400);
  }
}
