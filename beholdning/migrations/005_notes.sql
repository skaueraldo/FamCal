create table if not exists notes (
  id text primary key,
  owner text not null,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_owner_idx on notes (owner, updated_at desc);
