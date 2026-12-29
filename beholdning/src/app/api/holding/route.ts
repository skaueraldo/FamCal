import { json, requireOwner } from "@/lib/owner";
import { removeHolding, setHolding } from "@/lib/portfolio";
import { getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as {
    symbol?: string;
    name?: string;
    quantity?: number;
    gav?: number;
  } | null;
  const symbol = normalizeSymbol(body?.symbol ?? "");
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  try {
    const quote = await getQuote(symbol);
    await setHolding(owner, {
      symbol,
      name: body?.name?.trim() || quote.name,
      quantity: Number(body?.quantity),
      gav: Number(body?.gav),
    });
    return json({ ok: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kunne ikke lagre." }, 400);
  }
}

export async function DELETE(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const symbol = normalizeSymbol(new URL(request.url).searchParams.get("symbol") ?? "");
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  await removeHolding(owner, symbol);
  return json({ ok: true });
}
