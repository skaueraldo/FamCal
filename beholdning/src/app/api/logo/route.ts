import { logoResponse } from "@/lib/market";
import { requireOwner } from "@/lib/owner";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const symbol = new URL(request.url).searchParams.get("symbol") ?? "";
  return logoResponse(symbol);
}
