import { json, requireOwner } from "@/lib/owner";
import { firstHoldingStart, getHoldings, portfolioHistory, portfolioHistoryBetween } from "@/lib/portfolio";
import { getChart, getChartBetween } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const url = new URL(request.url);
  const period = url.searchParams.get("period") ?? "1m";
  const from = Number(url.searchParams.get("from") ?? "");
  const to = Number(url.searchParams.get("to") ?? "");
  if (Number.isFinite(from) && Number.isFinite(to) && from > 0 && to > from) {
    const [portfolio, index] = await Promise.all([
      portfolioHistoryBetween(owner, from, to),
      getChartBetween("OSEBX.OL", from, to).catch(() => []),
    ]);
    return json({ portfolio: portfolio.points, index });
  }
  const since = period === "max" ? firstHoldingStart(await getHoldings(owner)) : null;
  const [portfolio, index] = await Promise.all([
    portfolioHistory(owner, period),
    since ? getChartBetween("OSEBX.OL", since, Date.now()).catch(() => []) : getChart("OSEBX.OL", period).catch(() => []),
  ]);
  return json({ portfolio: portfolio.points, index });
}
