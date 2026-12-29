import { json, requireOwner } from "@/lib/owner";
import { setHide } from "@/lib/portfolio";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as { hide?: boolean } | null;
  await setHide(owner, Boolean(body?.hide));
  return json({ ok: true });
}
