import { getNews, getOrderBook, getProfile } from "@/lib/market";
import { json, requireOwner } from "@/lib/owner";
import { getHoldings, holdingStart } from "@/lib/portfolio";
import { getChart, getChartBetween, getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const symbol = normalizeSymbol(new URL(request.url).searchParams.get("symbol") ?? "");
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  try {
    const quote = await getQuote(symbol);
    const holding = (await getHoldings(owner)).find((row) => row.symbol === symbol);
    const ownedStart = holdingStart(holding?.bought_on);
    const [chart, news, book, profile] = await Promise.all([
      ownedStart ? getChartBetween(symbol, ownedStart, Date.now()) : getChart(symbol, "max"),
      getNews(symbol, quote.name).catch(() => []),
      getOrderBook(symbol).catch(() => ({ levels: [], updated: null, source: "Oslo Børs" })),
      getProfile(symbol).catch(() => null),
    ]);
    return json({
      quote,
      chart,
      news,
      book,
      analyst: profile?.analyst ?? null,
      keys: profile?.keys ?? null,
    });
  } catch {
    return json({ error: "Fant ikke aksjen." }, 404);
  }
}
