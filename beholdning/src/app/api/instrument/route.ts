import { json, requireOwner } from "@/lib/owner";
import { getChart, getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const url = new URL(request.url);
  const symbol = normalizeSymbol(url.searchParams.get("symbol") ?? "");
  const period = url.searchParams.get("period") ?? "1m";
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  try {
    const [quote, chart] = await Promise.all([getQuote(symbol), getChart(symbol, period)]);
    return json({ quote, chart });
  } catch {
    return json({ error: "Fant ikke aksjen." }, 404);
  }
}
