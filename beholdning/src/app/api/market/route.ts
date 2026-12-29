import { json, requireOwner } from "@/lib/owner";
import { getQuotes, MARKET_SYMBOLS } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const quotes = await getQuotes(MARKET_SYMBOLS);
  const rows = MARKET_SYMBOLS.map((symbol) => quotes[symbol]).filter(Boolean);
  return json({ rows });
}
