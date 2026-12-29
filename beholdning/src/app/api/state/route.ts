import { json, requireOwner } from "@/lib/owner";
import { getTransactions, snapshot } from "@/lib/portfolio";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const data = await snapshot(owner);
  const transactions = await getTransactions(owner);
  return json({ ...data, transactions });
}
