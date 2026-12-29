import { json, requireOwner } from "@/lib/owner";
import { firstHoldingStart, getHoldings, getWatchlists, holdingStart } from "@/lib/portfolio";
import { getChart, getChartBetween } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const url = new URL(request.url);
  const period = url.searchParams.get("period") ?? "1m";
  const from = Number(url.searchParams.get("from") ?? "");
  const to = Number(url.searchParams.get("to") ?? "");
  const custom = Number.isFinite(from) && Number.isFinite(to) && from > 0 && to > from;
  const holdings = await getHoldings(owner);
  const lists = await getWatchlists(owner);
  const symbols = [...new Set([...holdings.map((h) => h.symbol), ...lists.flatMap((list) => list.items.map((item) => item.symbol))])];
  const portfolioStart = firstHoldingStart(holdings);
  const entries = await Promise.all(
    symbols.map(async (symbol) => {
      try {
        const holding = holdings.find((row) => row.symbol === symbol);
        const ownedStart = period === "max" ? holdingStart(holding?.bought_on) ?? portfolioStart : null;
        const chart = custom
          ? await getChartBetween(symbol, from, to)
          : ownedStart
            ? await getChartBetween(symbol, ownedStart, Date.now())
            : await getChart(symbol, period);
        if (chart.length < 2 || !chart[0].v) return [symbol, null] as const;
        const changePercent = ((chart[chart.length - 1].v - chart[0].v) / chart[0].v) * 100;
        return [symbol, changePercent] as const;
      } catch {
        return [symbol, null] as const;
      }
    }),
  );
  const returns: Record<string, number> = {};
  for (const [symbol, value] of entries) {
    if (value != null) returns[symbol] = value;
  }
  return json({ returns });
}
