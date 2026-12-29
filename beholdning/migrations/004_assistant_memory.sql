create table if not exists chat_threads (
  id text primary key,
  owner text not null,
  title text not null,
  context text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id text primary key,
  thread_id text not null references chat_threads(id) on delete cascade,
  owner text not null,
  role text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists assistant_memory (
  id text primary key,
  owner text not null,
  kind text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_threads_owner_idx on chat_threads (owner, updated_at desc);
create index if not exists chat_messages_thread_idx on chat_messages (thread_id, created_at);
create index if not exists assistant_memory_owner_idx on assistant_memory (owner, created_at desc);
