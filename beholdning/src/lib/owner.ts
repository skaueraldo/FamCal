import { requireIdentity } from "../../cursor/identity";

export async function requireOwner(request: Request): Promise<string | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return Response.json({ error: "Bare innloggede personer kan bruke kontoen." }, { status: 403 });
  }
  return `${identity.stage}:${identity.sub}`;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
