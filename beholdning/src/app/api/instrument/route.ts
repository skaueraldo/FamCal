import { json, requireOwner } from "@/lib/owner";
import { getHoldings, holdingStart } from "@/lib/portfolio";
import { getChart, getChartBetween, getQuote, normalizeSymbol } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const url = new URL(request.url);
  const symbol = normalizeSymbol(url.searchParams.get("symbol") ?? "");
  const period = url.searchParams.get("period") ?? "1m";
  const from = Number(url.searchParams.get("from") ?? "");
  const to = Number(url.searchParams.get("to") ?? "");
  if (!symbol) return json({ error: "Ugyldig symbol." }, 400);
  try {
    const holding = (await getHoldings(owner)).find((row) => row.symbol === symbol);
    const ownedStart = period === "max" ? holdingStart(holding?.bought_on) : null;
    const chartPromise =
      Number.isFinite(from) && Number.isFinite(to) && from > 0 && to > from
        ? getChartBetween(symbol, from, to)
        : ownedStart
          ? getChartBetween(symbol, ownedStart, Date.now())
          : getChart(symbol, period);
    const [quote, chart] = await Promise.all([getQuote(symbol), chartPromise]);
    return json({ quote, chart });
  } catch {
    return json({ error: "Fant ikke aksjen." }, 404);
  }
}
