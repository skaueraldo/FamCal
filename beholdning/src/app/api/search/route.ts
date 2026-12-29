import { json, requireOwner } from "@/lib/owner";
import { searchSymbols } from "@/lib/quotes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  try {
    return json({ hits: await searchSymbols(q) });
  } catch {
    return json({ hits: [], error: "Søket feilet." }, 502);
  }
}
