import { sql } from "./db";
import { newId } from "./ids";
import { getChart, getChartBetween, getQuote, getQuotes, type Quote } from "./quotes";

export type HoldingRow = {
  symbol: string;
  name: string;
  quantity: number;
  gav: number;
  bought_on: string | null;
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
  seed_version: number;
};

const USER_HOLDINGS = [
  { symbol: "DNB.OL", name: "DNB Bank", quantity: 1, gav: 304.8144, boughtOn: "2026-02-20" },
  { symbol: "ENDUR.OL", name: "Endúr", quantity: 1, gav: 108.1396, boughtOn: "2026-09-02" },
  { symbol: "KIT.OL", name: "Kitron", quantity: 10, gav: 99.1819, boughtOn: "2026-04-08" },
  { symbol: "KOG.OL", name: "Kongsberg Gruppen", quantity: 2, gav: 295.1963, boughtOn: "2025-10-24" },
  { symbol: "NHY.OL", name: "Norsk Hydro", quantity: 1, gav: 89.8605, boughtOn: "2026-03-09" },
  { symbol: "STB.OL", name: "Storebrand", quantity: 2, gav: 179.3818, boughtOn: "2026-02-25" },
];

export function holdingStart(boughtOn: string | null | undefined): number | null {
  if (!boughtOn) return null;
  const time = Date.parse(`${boughtOn}T00:00:00+01:00`);
  return Number.isFinite(time) ? time : null;
}

export function firstHoldingStart(holdings: HoldingRow[]): number | null {
  const starts = holdings.map((h) => holdingStart(h.bought_on)).filter((value): value is number => value != null);
  return starts.length ? Math.min(...starts) : null;
}

function n(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

function day(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

export async function ensureAccount(owner: string): Promise<Account> {
  const rows = await sql<Account>(
    "select name, cash, hide_balances, seeded, seed_version from accounts where owner = $1",
    [owner],
  );
  if (rows[0]) {
    const account = {
      name: rows[0].name,
      cash: n(rows[0].cash),
      hide_balances: Boolean(rows[0].hide_balances),
      seeded: Boolean(rows[0].seeded),
      seed_version: n(rows[0].seed_version ?? 1),
    };
    if (account.seed_version < 2) {
      await replaceSampleIfUntouched(owner);
      return ensureAccount(owner);
    }
    if (account.seed_version < 5) {
      await applyPurchaseDates(owner);
      return ensureAccount(owner);
    }
    return account;
  }
  await sql("insert into accounts (owner, cash, seeded, seed_version) values ($1, $2, false, 1)", [owner, 0]);
  await seedUserPortfolio(owner);
  return ensureAccount(owner);
}

async function replaceSampleIfUntouched(owner: string): Promise<void> {
  const holdings = await getHoldings(owner);
  const symbols = new Set(holdings.map((h) => h.symbol));
  const looksLikeSample = symbols.has("EQNR.OL") || symbols.has("MOWI.OL") || symbols.has("ORK.OL");
  if (looksLikeSample) {
    await sql("delete from watchlist_items where list_id in (select id from watchlists where owner = $1)", [owner]);
    await sql("delete from watchlists where owner = $1", [owner]);
    await sql("delete from holdings where owner = $1", [owner]);
    await sql("delete from transactions where owner = $1", [owner]);
    await seedUserPortfolio(owner);
    return;
  }
  await sql("update accounts set seed_version = 2 where owner = $1", [owner]);
}

async function applyPurchaseDates(owner: string): Promise<void> {
  for (const holding of USER_HOLDINGS) {
    await sql(
      "update holdings set bought_on = $3 where owner = $1 and symbol = $2",
      [owner, holding.symbol, holding.boughtOn],
    );
    await sql(
      `update transactions
       set created_at = $4
       where owner = $1 and symbol = $2 and kind = 'open' and quantity = $3`,
      [owner, holding.symbol, holding.quantity, `${holding.boughtOn}T12:00:00+01:00`],
    );
  }
  await sql("update accounts set seed_version = 5 where owner = $1", [owner]);
}

async function seedUserPortfolio(owner: string): Promise<void> {
  await sql("update accounts set cash = $2, seeded = false, seed_version = 5 where owner = $1", [owner, 4871]);
  for (const h of USER_HOLDINGS) {
    await sql(
      "insert into holdings (owner, symbol, name, quantity, gav, bought_on) values ($1, $2, $3, $4, $5, $6)",
      [owner, h.symbol, h.name, h.quantity, h.gav, h.boughtOn],
    );
    await sql(
      "insert into transactions (id, owner, kind, symbol, name, quantity, price, amount, created_at) values ($1,$2,'open',$3,$4,$5,$6,$7,$8)",
      [newId(), owner, h.symbol, h.name, h.quantity, h.gav, 0, `${h.boughtOn}T12:00:00+01:00`],
    );
  }
  const id = newId();
  await sql("insert into watchlists (id, owner, name, sort_order) values ($1, $2, $3, 0)", [id, owner, "Mine aksjer"]);
}

export async function getHoldings(owner: string): Promise<HoldingRow[]> {
  const rows = await sql<HoldingRow>(
    "select symbol, name, quantity, gav, bought_on from holdings where owner = $1 order by name",
    [owner],
  );
  return rows.map((r) => ({
    ...r,
    quantity: n(r.quantity),
    gav: n(r.gav),
    bought_on: day(r.bought_on),
  }));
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
  const dividends = await getDividendTotals(owner);
  return { account, holdings, watchlists, quotes, dividends, sample: false };
}

export async function getDividendTotals(owner: string): Promise<Record<string, number>> {
  const rows = await sql<{ symbol: string | null; total: number }>(
    `select symbol, coalesce(sum(amount), 0) as total
     from transactions
     where owner = $1 and kind = 'dividend'
     group by symbol`,
    [owner],
  );
  const out: Record<string, number> = {};
  for (const row of rows) {
    if (row.symbol) out[row.symbol] = n(row.total);
  }
  return out;
}

export async function recordDividend(
  owner: string,
  input: { symbol: string; name: string; amount: number },
): Promise<void> {
  await ensureAccount(owner);
  if (!(input.amount > 0)) throw new Error("Utbyttet må være større enn null.");
  await sql("update accounts set cash = cash + $2 where owner = $1", [owner, input.amount]);
  await sql(
    "insert into transactions (id, owner, kind, symbol, name, amount) values ($1, $2, 'dividend', $3, $4, $5)",
    [newId(), owner, input.symbol, input.name, input.amount],
  );
}

export async function setCash(owner: string, cash: number): Promise<void> {
  await ensureAccount(owner);
  if (!(cash >= 0)) throw new Error("Beløpet kan ikke være negativt.");
  const account = await ensureAccount(owner);
  const delta = cash - account.cash;
  await sql("update accounts set cash = $2 where owner = $1", [owner, cash]);
  if (Math.abs(delta) > 0.001) {
    await sql("insert into transactions (id, owner, kind, amount) values ($1, $2, $3, $4)", [
      newId(),
      owner,
      delta > 0 ? "deposit" : "withdraw",
      delta,
    ]);
  }
}

export async function setReturn(owner: string, symbol: string, returnPct: number, last: number): Promise<void> {
  const holding = (await getHoldings(owner)).find((h) => h.symbol === symbol);
  if (!holding) throw new Error("Du eier ikke den aksjen.");
  const gav = last / (1 + returnPct / 100);
  if (!(gav > 0)) throw new Error("Avkastningen gir ugyldig GAV.");
  await sql("update holdings set gav = $3 where owner = $1 and symbol = $2", [owner, symbol, gav]);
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
  const since = period === "max" ? firstHoldingStart(holdings) : null;
  if (since) return portfolioHistoryBetween(owner, since, Date.now());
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

export async function portfolioHistoryBetween(owner: string, from: number, to: number) {
  const account = await ensureAccount(owner);
  const holdings = await getHoldings(owner);
  if (holdings.length === 0) {
    return { points: [] as { t: number; v: number }[], cash: account.cash };
  }
  const charts = await Promise.all(holdings.map((h) => getChartBetween(h.symbol, from, to).catch(() => [])));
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
