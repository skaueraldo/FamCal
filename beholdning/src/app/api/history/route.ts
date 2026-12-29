import { json, requireOwner } from "@/lib/owner";
import { portfolioHistory } from "@/lib/portfolio";
import { getChart } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const period = new URL(request.url).searchParams.get("period") ?? "1m";
  const [portfolio, index] = await Promise.all([
    portfolioHistory(owner, period),
    getChart("OSEBX.OL", period).catch(() => []),
  ]);
  return json({ portfolio: portfolio.points, index });
}
