import { createNote, listNotes, saveNote } from "@/lib/notes";
import { json, requireOwner } from "@/lib/owner";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  return json({ notes: await listNotes(owner) });
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;
  const body = (await request.json().catch(() => null)) as { action?: string; title?: string; id?: string; body?: string } | null;
  try {
    if (body?.action === "create") {
      const note = await createNote(owner, body.title ?? "");
      return json({ note, notes: await listNotes(owner) });
    }
    if (body?.action === "save" && body.id) {
      await saveNote(owner, body.id, body.body ?? "");
      return json({ notes: await listNotes(owner) });
    }
    return json({ error: "Ukjent handling." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Notatet kunne ikke lagres." }, 400);
  }
}
