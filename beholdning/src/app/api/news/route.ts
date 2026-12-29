import { learnFromMarket } from "@/lib/assistant";
import { filterNews, getNews, getWorldNews } from "@/lib/market";
import { json, requireOwner } from "@/lib/owner";
import { firstHoldingStart, getHoldings, getWatchlists } from "@/lib/portfolio";
import { getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const url = new URL(request.url);
  const period = url.searchParams.get("period") ?? "1m";
  const from = Number(url.searchParams.get("from") ?? "");
  const to = Number(url.searchParams.get("to") ?? "");
  const only = normalizeSymbol(url.searchParams.get("symbol") ?? "");
  if (url.searchParams.get("scope") === "world") {
    const world = await getWorldNews();
    await learnFromMarket(owner).catch(() => undefined);
    const start = Number.isFinite(from) && from > 0 ? from : period === "max" ? Date.now() - 90 * 86400000 : undefined;
    const items = filterNews(world, period, start, Number.isFinite(to) && to > 0 ? to : undefined);
    return json({ items });
  }
  const holdings = await getHoldings(owner);
  const lists = await getWatchlists(owner);
  const symbols = only
    ? [only]
    : [...new Set([...holdings.map((h) => h.symbol), ...lists.flatMap((list) => list.items.map((item) => item.symbol))])];
  const batches = await Promise.all(
    symbols.map(async (symbol) => {
      const holding = holdings.find((h) => h.symbol === symbol);
      let name = holding?.name ?? symbol;
      if (!holding) {
        try {
          name = (await getQuote(symbol)).name;
        } catch {
          name = symbol;
        }
      }
      try {
        return await getNews(symbol, name);
      } catch {
        return [];
      }
    }),
  );
  const seen = new Set<string>();
  const since = period === "max" ? firstHoldingStart(holdings) : null;
  const items = filterNews(
    batches.flat().sort((a, b) => b.published - a.published),
    period,
    Number.isFinite(from) && from > 0 ? from : since ?? undefined,
    Number.isFinite(to) && to > 0 ? to : undefined,
  ).filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  return json({ items: items.slice(0, 40) });
}
