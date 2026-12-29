import { sql } from "./db";
import { newId } from "./ids";
import type { ChatTurn } from "./assistant";

export type ChatThread = { id: string; title: string; updated_at: string };

export async function listThreads(owner: string): Promise<ChatThread[]> {
  const rows = await sql<ChatThread>(
    "select id, title, updated_at from chat_threads where owner = $1 order by updated_at desc limit 30",
    [owner],
  );
  return rows.map((row) => ({ ...row, updated_at: new Date(row.updated_at).toISOString() }));
}

export async function loadThread(owner: string, threadId: string): Promise<ChatTurn[]> {
  const rows = await sql<{ role: "you" | "app"; body: string }>(
    "select role, body from chat_messages where owner = $1 and thread_id = $2 order by created_at",
    [owner, threadId],
  );
  return rows.map((row) => ({ role: row.role, text: row.body }));
}

export async function latestThread(owner: string): Promise<string | null> {
  const rows = await sql<{ id: string }>(
    "select id from chat_threads where owner = $1 order by updated_at desc limit 1",
    [owner],
  );
  return rows[0]?.id ?? null;
}

export async function createThread(owner: string, title: string, context: string | null): Promise<string> {
  const id = newId();
  await sql("insert into chat_threads (id, owner, title, context) values ($1, $2, $3, $4)", [
    id,
    owner,
    title.slice(0, 180),
    context,
  ]);
  return id;
}

export async function appendMessage(owner: string, threadId: string, role: "you" | "app", text: string): Promise<void> {
  await sql("insert into chat_messages (id, thread_id, owner, role, body) values ($1, $2, $3, $4, $5)", [
    newId(),
    threadId,
    owner,
    role,
    text.slice(0, 4000),
  ]);
  await sql("update chat_threads set updated_at = now() where owner = $1 and id = $2", [owner, threadId]);
}

export async function remember(owner: string, kind: string, body: string): Promise<void> {
  const text = body.trim().slice(0, 500);
  if (!text) return;
  await sql("insert into assistant_memory (id, owner, kind, body) values ($1, $2, $3, $4)", [newId(), owner, kind, text]);
  await sql(
    `delete from assistant_memory
     where owner = $1 and id not in (
       select id from assistant_memory where owner = $1 order by created_at desc limit 80
     )`,
    [owner],
  );
}

export async function recentMemory(owner: string): Promise<string[]> {
  const rows = await sql<{ body: string }>(
    "select body from assistant_memory where owner = $1 order by created_at desc limit 12",
    [owner],
  );
  return rows.map((row) => row.body);
}

export async function rememberedToday(owner: string, kind: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    "select id from assistant_memory where owner = $1 and kind = $2 and created_at::date = current_date limit 1",
    [owner, kind],
  );
  return rows.length > 0;
}
