import { sql } from "./db";
import { newId } from "./ids";

export type Note = {
  id: string;
  title: string;
  body: string;
  updated_at: string;
};

function present(row: Note): Note {
  return { ...row, updated_at: new Date(row.updated_at).toISOString() };
}

export async function listNotes(owner: string): Promise<Note[]> {
  const rows = await sql<Note>(
    "select id, title, body, updated_at from notes where owner = $1 order by updated_at desc",
    [owner],
  );
  return rows.map(present);
}

export async function createNote(owner: string, title: string): Promise<Note> {
  const id = newId();
  const name = title.trim().slice(0, 80) || "Uten navn";
  await sql("insert into notes (id, owner, title, body) values ($1, $2, $3, '')", [id, owner, name]);
  const rows = await sql<Note>("select id, title, body, updated_at from notes where owner = $1 and id = $2", [owner, id]);
  return present(rows[0]);
}

export async function saveNote(owner: string, id: string, body: string): Promise<void> {
  await sql("update notes set body = $3, updated_at = now() where owner = $1 and id = $2", [owner, id, body.slice(0, 20000)]);
}
