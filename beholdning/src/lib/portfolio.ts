import { sql } from "./db";
import { newId } from "./ids";
import { getChart, getQuote, getQuotes, type Quote } from "./quotes";

export type HoldingRow = {
  symbol: string;
  name: string;
  quantity: number;
  gav: number;
};

export type Watchlist = {
  id: string;
  name: string;
  items: { symbol: string; name: string }[];
};

export type Txn = {
  id: string;
  kind: string;
  symbol: string | null;
  name: string | null;
  quantity: number | null;
  price: number | null;
  amount: number;
  created_at: string;
};

export type Account = {
  name: string;
  cash: number;
  hide_balances: boolean;
  seeded: boolean;
};

function n(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

export async function ensureAccount(owner: string): Promise<Account> {
  const rows = await sql<Account>(
    "select name, cash, hide_balances, seeded from accounts where owner = $1",
    [owner],
  );
  if (rows[0]) {
    return {
      name: rows[0].name,
      cash: n(rows[0].cash),
      hide_balances: Boolean(rows[0].hide_balances),
      seeded: Boolean(rows[0].seeded),
    };
  }
  await sql("insert into accounts (owner, cash, seeded) values ($1, $2, false)", [owner, 0]);
  await seedSample(owner);
  return ensureAccount(owner);
}

async function seedSample(owner: string): Promise<void> {
  const holdings = [
    { symbol: "EQNR.OL", name: "Equinor", quantity: 42, gav: 312.4 },
    { symbol: "DNB.OL", name: "DNB Bank", quantity: 55, gav: 248.1 },
    { symbol: "KOG.OL", name: "Kongsberg Gruppen", quantity: 18, gav: 986.0 },
    { symbol: "NHY.OL", name: "Norsk Hydro", quantity: 90, gav: 62.35 },
    { symbol: "MOWI.OL", name: "Mowi", quantity: 36, gav: 188.7 },
    { symbol: "ORK.OL", name: "Orkla", quantity: 70, gav: 78.2 },
  ];
  await sql("update accounts set cash = $2, seeded = true where owner = $1", [owner, 28450]);
  for (const h of holdings) {
    await sql(
      "insert into holdings (owner, symbol, name, quantity, gav) values ($1, $2, $3, $4, $5)",
      [owner, h.symbol, h.name, h.quantity, h.gav],
    );
    await sql(
      "insert into transactions (id, owner, kind, symbol, name, quantity, price, amount) values ($1,$2,'buy',$3,$4,$5,$6,$7)",
      [newId(), owner, h.symbol, h.name, h.quantity, h.gav, -(h.quantity * h.gav)],
    );
  }
  await sql(
    "insert into transactions (id, owner, kind, amount) values ($1, $2, 'deposit', $3)",
    [newId(), owner, 120000],
  );

  const lists = [
    {
      name: "Mine aksjer",
      items: [
        { symbol: "AKER.OL", name: "Aker" },
        { symbol: "TEL.OL", name: "Telenor" },
        { symbol: "YAR.OL", name: "Yara International" },
        { symbol: "SALM.OL", name: "SalMar" },
        { symbol: "AKRBP.OL", name: "Aker BP" },
      ],
    },
    {
      name: "Utbytte",
      items: [
        { symbol: "DNB.OL", name: "DNB Bank" },
        { symbol: "STB.OL", name: "Storebrand" },
        { symbol: "GJF.OL", name: "Gjensidige Forsikring" },
      ],
    },
  ];
  let order = 0;
  for (const list of lists) {
    const id = newId();
    await sql("insert into watchlists (id, owner, name, sort_order) values ($1, $2, $3, $4)", [
      id,
      owner,
      list.name,
      order++,
    ]);
    for (const item of list.items) {
      await sql("insert into watchlist_items (list_id, symbol, name) values ($1, $2, $3)", [
        id,
        item.symbol,
        item.name,
      ]);
    }
  }
}

export async function getHoldings(owner: string): Promise<HoldingRow[]> {
  const rows = await sql<HoldingRow>(
    "select symbol, name, quantity, gav from holdings where owner = $1 order by name",
    [owner],
  );
  return rows.map((r) => ({ ...r, quantity: n(r.quantity), gav: n(r.gav) }));
}

export async function getWatchlists(owner: string): Promise<Watchlist[]> {
  const lists = await sql<{ id: string; name: string }>(
    "select id, name from watchlists where owner = $1 order by sort_order, name",
    [owner],
  );
  const items = await sql<{ list_id: string; symbol: string; name: string }>(
    `select i.list_id, i.symbol, i.name
     from watchlist_items i
     join watchlists w on w.id = i.list_id
     where w.owner = $1
     order by i.added_at`,
    [owner],
  );
  return lists.map((list) => ({
    id: list.id,
    name: list.name,
    items: items.filter((item) => item.list_id === list.id).map(({ symbol, name }) => ({ symbol, name })),
  }));
}

export async function getTransactions(owner: string): Promise<Txn[]> {
  const rows = await sql<Txn>(
    `select id, kind, symbol, name, quantity, price, amount, created_at
     from transactions where owner = $1 order by created_at desc limit 200`,
    [owner],
  );
  return rows.map((r) => ({
    ...r,
    quantity: r.quantity == null ? null : n(r.quantity),
    price: r.price == null ? null : n(r.price),
    amount: n(r.amount),
    created_at: new Date(r.created_at).toISOString(),
  }));
}

export async function snapshot(owner: string) {
  const account = await ensureAccount(owner);
  const holdings = await getHoldings(owner);
  const watchlists = await getWatchlists(owner);
  const symbols = [
    ...holdings.map((h) => h.symbol),
    ...watchlists.flatMap((l) => l.items.map((i) => i.symbol)),
    "OSEBX.OL",
  ];
  const quotes = await getQuotes(symbols);
  return { account, holdings, watchlists, quotes, sample: account.seeded };
}

export async function setHide(owner: string, hide: boolean): Promise<void> {
  await ensureAccount(owner);
  await sql("update accounts set hide_balances = $2 where owner = $1", [owner, hide]);
}

export async function clearSampleFlag(owner: string): Promise<void> {
  await sql("update accounts set seeded = false where owner = $1", [owner]);
}

export async function trade(
  owner: string,
  input: { side: "buy" | "sell"; symbol: string; name: string; quantity: number; price?: number },
): Promise<void> {
  await ensureAccount(owner);
  const quote = await getQuote(input.symbol);
  const price = input.price && input.price > 0 ? input.price : quote.last;
  const quantity = input.quantity;
  if (!(quantity > 0) || !(price > 0)) throw new Error("Antall og kurs må være større enn null.");
  const amount = quantity * price;
  const account = await ensureAccount(owner);
  const holding = (await getHoldings(owner)).find((h) => h.symbol === input.symbol);

  if (input.side === "buy") {
    if (account.cash + 1e-8 < amount) throw new Error("Ikke nok tilgjengelig beløp.");
    const nextQty = (holding?.quantity ?? 0) + quantity;
    const nextGav = holding ? (holding.quantity * holding.gav + amount) / nextQty : price;
    await sql("update accounts set cash = cash - $2, seeded = false where owner = $1", [owner, amount]);
    await sql(
      `insert into holdings (owner, symbol, name, quantity, gav)
       values ($1, $2, $3, $4, $5)
       on conflict (owner, symbol) do update set quantity = $4, gav = $5, name = $3`,
      [owner, input.symbol, input.name || quote.name, nextQty, nextGav],
    );
    await sql(
      "insert into transactions (id, owner, kind, symbol, name, quantity, price, amount) values ($1,$2,'buy',$3,$4,$5,$6,$7)",
      [newId(), owner, input.symbol, input.name || quote.name, quantity, price, -amount],
    );
    return;
  }

  if (!holding || holding.quantity + 1e-8 < quantity) throw new Error("Du eier ikke så mange aksjer.");
  const nextQty = holding.quantity - quantity;
  await sql("update accounts set cash = cash + $2, seeded = false where owner = $1", [owner, amount]);
  if (nextQty <= 1e-8) {
    await sql("delete from holdings where owner = $1 and symbol = $2", [owner, input.symbol]);
  } else {
    await sql("update holdings set quantity = $3 where owner = $1 and symbol = $2", [
      owner,
      input.symbol,
      nextQty,
    ]);
  }
  await sql(
    "insert into transactions (id, owner, kind, symbol, name, quantity, price, amount) values ($1,$2,'sell',$3,$4,$5,$6,$7)",
    [newId(), owner, input.symbol, holding.name, quantity, price, amount],
  );
}

export async function setHolding(
  owner: string,
  input: { symbol: string; name: string; quantity: number; gav: number },
): Promise<void> {
  await ensureAccount(owner);
  if (!(input.quantity > 0) || !(input.gav > 0)) throw new Error("Antall og GAV må være større enn null.");
  await sql(
    `insert into holdings (owner, symbol, name, quantity, gav)
     values ($1, $2, $3, $4, $5)
     on conflict (owner, symbol) do update set quantity = $4, gav = $5, name = $3`,
    [owner, input.symbol, input.name, input.quantity, input.gav],
  );
  await clearSampleFlag(owner);
}

export async function removeHolding(owner: string, symbol: string): Promise<void> {
  await sql("delete from holdings where owner = $1 and symbol = $2", [owner, symbol]);
  await clearSampleFlag(owner);
}

export async function moveCash(owner: string, kind: "deposit" | "withdraw", amount: number): Promise<void> {
  await ensureAccount(owner);
  if (!(amount > 0)) throw new Error("Beløpet må være større enn null.");
  const account = await ensureAccount(owner);
  if (kind === "withdraw" && account.cash + 1e-8 < amount) throw new Error("Ikke nok på saldo.");
  const delta = kind === "deposit" ? amount : -amount;
  await sql("update accounts set cash = cash + $2, seeded = false where owner = $1", [owner, delta]);
  await sql("insert into transactions (id, owner, kind, amount) values ($1, $2, $3, $4)", [
    newId(),
    owner,
    kind,
    delta,
  ]);
}

export async function createList(owner: string, name: string): Promise<string> {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) throw new Error("Listen må ha et navn.");
  const id = newId();
  await sql("insert into watchlists (id, owner, name, sort_order) values ($1, $2, $3, 99)", [
    id,
    owner,
    trimmed,
  ]);
  await clearSampleFlag(owner);
  return id;
}

export async function renameList(owner: string, id: string, name: string): Promise<void> {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) throw new Error("Listen må ha et navn.");
  await sql("update watchlists set name = $3 where owner = $1 and id = $2", [owner, id, trimmed]);
}

export async function deleteList(owner: string, id: string): Promise<void> {
  await sql("delete from watchlist_items where list_id in (select id from watchlists where owner = $1 and id = $2)", [
    owner,
    id,
  ]);
  await sql("delete from watchlists where owner = $1 and id = $2", [owner, id]);
}

export async function addWatch(
  owner: string,
  listId: string,
  symbol: string,
  name: string,
): Promise<void> {
  const lists = await sql<{ id: string }>("select id from watchlists where owner = $1 and id = $2", [
    owner,
    listId,
  ]);
  if (!lists[0]) throw new Error("Fant ikke listen.");
  await sql(
    `insert into watchlist_items (list_id, symbol, name) values ($1, $2, $3)
     on conflict (list_id, symbol) do nothing`,
    [listId, symbol, name],
  );
  await clearSampleFlag(owner);
}

export async function removeWatch(owner: string, listId: string, symbol: string): Promise<void> {
  await sql(
    `delete from watchlist_items
     where symbol = $3 and list_id in (select id from watchlists where owner = $1 and id = $2)`,
    [owner, listId, symbol],
  );
}

export async function portfolioHistory(owner: string, period: string) {
  const account = await ensureAccount(owner);
  const holdings = await getHoldings(owner);
  if (holdings.length === 0) {
    return { points: [] as { t: number; v: number }[], cash: account.cash };
  }
  const charts = await Promise.all(holdings.map((h) => getChart(h.symbol, period).catch(() => [])));
  const maps = charts.map((points) => {
    const m = new Map<number, number>();
    for (const p of points) m.set(p.t, p.v);
    return m;
  });
  const stamps = [...new Set(charts.flatMap((c) => c.map((p) => p.t)))].sort((a, b) => a - b);
  const last = holdings.map(() => 0);
  const points: { t: number; v: number }[] = [];
  for (const t of stamps) {
    let value = account.cash;
    let ready = true;
    for (let i = 0; i < holdings.length; i++) {
      const px = maps[i].get(t);
      if (px != null) last[i] = px;
      if (!last[i]) ready = false;
      value += holdings[i].quantity * last[i];
    }
    if (ready) points.push({ t, v: value });
  }
  return { points, cash: account.cash };
}

export function enrichHoldings(holdings: HoldingRow[], quotes: Record<string, Quote>) {
  return holdings.map((h) => {
    const q = quotes[h.symbol];
    const last = q?.last ?? h.gav;
    const market = h.quantity * last;
    const cost = h.quantity * h.gav;
    const pnl = market - cost;
    const pnlPct = cost ? (pnl / cost) * 100 : 0;
    const day = q ? h.quantity * q.change : 0;
    return { ...h, quote: q ?? null, last, market, cost, pnl, pnlPct, day };
  });
}
