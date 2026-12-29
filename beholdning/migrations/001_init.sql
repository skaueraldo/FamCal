create table if not exists accounts (
  owner text primary key,
  name text not null default 'Aksje- og fondskonto',
  cash numeric not null default 0,
  hide_balances boolean not null default false,
  seeded boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists holdings (
  owner text not null,
  symbol text not null,
  name text not null,
  quantity numeric not null,
  gav numeric not null,
  primary key (owner, symbol)
);

create table if not exists watchlists (
  id text primary key,
  owner text not null,
  name text not null,
  sort_order integer not null default 0
);

create table if not exists watchlist_items (
  list_id text not null references watchlists(id) on delete cascade,
  symbol text not null,
  name text not null,
  added_at timestamptz not null default now(),
  primary key (list_id, symbol)
);

create table if not exists transactions (
  id text primary key,
  owner text not null,
  kind text not null,
  symbol text,
  name text,
  quantity numeric,
  price numeric,
  amount numeric not null,
  created_at timestamptz not null default now()
);

create index if not exists holdings_owner_idx on holdings (owner);
create index if not exists watchlists_owner_idx on watchlists (owner);
create index if not exists transactions_owner_idx on transactions (owner, created_at desc);
