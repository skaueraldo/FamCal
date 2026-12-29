import { rankNews } from "@/lib/assistant";
import type { NewsItem } from "@/lib/market";
import { json, requireOwner } from "@/lib/owner";

export const runtime = "nodejs";

function itemsOf(value: unknown): NewsItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 60).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== "string" || typeof row.title !== "string" || typeof row.symbol !== "string") return [];
    return [
      {
        id: row.id.slice(0, 200),
        title: row.title.slice(0, 300),
        publisher: typeof row.publisher === "string" ? row.publisher.slice(0, 80) : "",
        url: typeof row.url === "string" ? row.url.slice(0, 500) : "",
        published: typeof row.published === "number" ? row.published : 0,
        symbol: row.symbol.slice(0, 20),
        name: typeof row.name === "string" ? row.name.slice(0, 80) : row.symbol,
      },
    ];
  });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as { items?: unknown } | null;
  try {
    const items = await rankNews(owner, itemsOf(body?.items));
    return json({ items });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Kunne ikke sortere nyhetene." }, 400);
  }
}
