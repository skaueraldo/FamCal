import { json, requireOwner } from "@/lib/owner";
import { recordDividend } from "@/lib/portfolio";
import { getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as {
    symbol?: string;
    name?: string;
    amount?: number;
  } | null;
  const symbol = normalizeSymbol(body?.symbol ?? "");
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  try {
    const quote = await getQuote(symbol);
    await recordDividend(owner, {
      symbol,
      name: body?.name?.trim() || quote.name,
      amount: Number(body?.amount),
    });
    return json({ ok: true });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kunne ikke lagre utbyttet." }, 400);
  }
}
