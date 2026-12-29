"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Chart } from "./Chart";
import { money, pct, qty, signedMoney, tone, when } from "@/lib/format";

type Quote = {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  last: number;
  previousClose: number;
  change: number;
  changePercent: number;
  dayHigh: number | null;
  dayLow: number | null;
  week52High: number | null;
  week52Low: number | null;
  volume: number | null;
};

type Holding = { symbol: string; name: string; quantity: number; gav: number };
type Watchlist = { id: string; name: string; items: { symbol: string; name: string }[] };
type Txn = {
  id: string;
  kind: string;
  symbol: string | null;
  name: string | null;
  quantity: number | null;
  price: number | null;
  amount: number;
  created_at: string;
};
type State = {
  account: { name: string; cash: number; hide_balances: boolean; seeded: boolean };
  holdings: Holding[];
  watchlists: Watchlist[];
  quotes: Record<string, Quote>;
  transactions: Txn[];
  dividends: Record<string, number>;
  sample: boolean;
};

type View = "oversikt" | "beholdning" | "lister" | "utbytte" | "assistent" | "transaksjoner" | "fordeling";
type Period = "1d" | "1w" | "1m" | "3m" | "ytd" | "1y" | "5y";

const PERIODS: { id: Period; label: string }[] = [
  { id: "1d", label: "1 d" },
  { id: "1w", label: "1 u" },
  { id: "1m", label: "1 m" },
  { id: "3m", label: "3 m" },
  { id: "ytd", label: "I år" },
  { id: "1y", label: "1 år" },
  { id: "5y", label: "5 år" },
];

const NAV: { id: View; label: string; group: string }[] = [
  { id: "oversikt", label: "Oversikt", group: "Min økonomi" },
  { id: "beholdning", label: "Beholdning", group: "Min økonomi" },
  { id: "transaksjoner", label: "Transaksjoner", group: "Min økonomi" },
  { id: "fordeling", label: "Fordeling", group: "Min økonomi" },
  { id: "utbytte", label: "Utbytte", group: "Min økonomi" },
  { id: "lister", label: "Mine lister", group: "Overvåkning" },
  { id: "assistent", label: "Assistent", group: "Overvåkning" },
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Noe gikk galt.");
  return data;
}

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [view, setView] = useState<View>("oversikt");
  const [symbol, setSymbol] = useState<string | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<{ symbol: string; name: string; exchange: string }[]>([]);
  const [period, setPeriod] = useState<Period>("1m");
  const [history, setHistory] = useState<{ portfolio: { t: number; v: number }[]; index: { t: number; v: number }[] }>({
    portfolio: [],
    index: [],
  });
  const [instrument, setInstrument] = useState<{ quote: Quote; chart: { t: number; v: number }[] } | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [chat, setChat] = useState<{ role: "you" | "app"; text: string }[]>([
    { role: "app", text: "Fortell meg hva som har endret seg. For eksempel «kjøpte 2 Kitron til 98», «utbytte Storebrand 120 kr» eller «tilgjengelig 4871»." },
  ]);
  const [draft, setDraft] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [dialog, setDialog] = useState<null | { type: string; symbol?: string; name?: string; side?: "buy" | "sell" }>(
    null,
  );

  const hide = state?.account.hide_balances ?? false;

  const load = useCallback(async () => {
    const data = await api<State>("/api/state");
    setState(data);
    setListId((current) => {
      if (current && data.watchlists.some((list) => list.id === current)) return current;
      return data.watchlists.find((list) => list.name === "Mine aksjer")?.id ?? data.watchlists[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("beholdning-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
    load().catch((err: Error) => setError(err.message));
    const timer = window.setInterval(() => {
      load().catch(() => undefined);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("beholdning-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!query.trim()) {
      setHits([]);
      return;
    }
    const handle = setTimeout(() => {
      api<{ hits: { symbol: string; name: string; exchange: string }[] }>(`/api/search?q=${encodeURIComponent(query)}`)
        .then((data) => setHits(data.hits))
        .catch(() => setHits([]));
    }, 180);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (view !== "oversikt" || symbol) return;
    api<{ portfolio: { t: number; v: number }[]; index: { t: number; v: number }[] }>(`/api/history?period=${period}`)
      .then(setHistory)
      .catch(() => setHistory({ portfolio: [], index: [] }));
  }, [view, symbol, period, state?.holdings.length]);

  useEffect(() => {
    if (!symbol) {
      setInstrument(null);
      return;
    }
    api<{ quote: Quote; chart: { t: number; v: number }[] }>(
      `/api/instrument?symbol=${encodeURIComponent(symbol)}&period=${period}`,
    )
      .then(setInstrument)
      .catch((err: Error) => setError(err.message));
  }, [symbol, period]);

  const rows = useMemo(() => {
    if (!state) return [];
    return state.holdings.map((h) => {
      const q = state.quotes[h.symbol];
      const last = q?.last ?? h.gav;
      const marketValue = h.quantity * last;
      const cost = h.quantity * h.gav;
      const pnl = marketValue - cost;
      return {
        ...h,
        quote: q,
        last,
        marketValue,
        cost,
        pnl,
        pnlPct: cost ? (pnl / cost) * 100 : 0,
        day: q ? h.quantity * q.change : 0,
        dayPct: q?.changePercent ?? 0,
        dividend: state.dividends?.[h.symbol] ?? 0,
      };
    });
  }, [state]);

  const marketValue = rows.reduce((sum, r) => sum + r.marketValue, 0);
  const equity = marketValue + (state?.account.cash ?? 0);
  const day = rows.reduce((sum, r) => sum + r.day, 0);
  const dayPct = equity - day ? (day / (equity - day)) * 100 : 0;
  const index = state?.quotes["OSEBX.OL"];

  function openSymbol(next: string) {
    setSymbol(next);
    setQuery("");
    setHits([]);
    setPeriod("1m");
  }

  async function refresh() {
    await load();
    if (symbol) {
      const data = await api<{ quote: Quote; chart: { t: number; v: number }[] }>(
        `/api/instrument?symbol=${encodeURIComponent(symbol)}&period=${period}`,
      );
      setInstrument(data);
    }
  }

  if (!state) {
    return (
      <div className="app">
        <header className="top">
          <div className="brand">
            <span className="mark">B</span> Beholdning
          </div>
        </header>
        <div className="main">{error ?? "Laster kontoen…"}</div>
      </div>
    );
  }

  const holding = symbol ? rows.find((r) => r.symbol === symbol) : undefined;
  const watched = symbol
    ? state.watchlists.some((list) => list.items.some((item) => item.symbol === symbol))
    : false;
  const activeList = state.watchlists.find((list) => list.id === listId) ?? state.watchlists[0];

  return (
    <div className="app">
      <header className="top">
        <button className="brand" style={{ border: 0, background: "transparent", padding: 0 }} onClick={() => { setView("oversikt"); setSymbol(null); }}>
          <span className="mark">B</span> Beholdning
        </button>
        <div className="search">
          <span className="glass">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Søk etter aksje, fond eller indeks"
            aria-label="Søk"
          />
          {hits.length > 0 ? (
            <div className="hits">
              {hits.map((hit) => (
                <button key={hit.symbol} className="hit" onClick={() => openSymbol(hit.symbol)}>
                  <span>
                    <strong>{hit.name}</strong>
                    <br />
                    <small>
                      {hit.symbol} · {hit.exchange}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="top-actions">
          <div className="account-chip">{state.account.name}</div>
          <button className="icon-btn" onClick={() => api("/api/account", { method: "POST", body: JSON.stringify({ hide: !hide }) }).then(load)} title="Skjul beløp">
            {hide ? "Vis" : "Skjul"}
          </button>
          <button className="icon-btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")} title="Tema">
            {theme === "light" ? "Mørk" : "Lys"}
          </button>
        </div>
      </header>

      <div className="shell">
        <nav className="nav">
          {["Min økonomi", "Overvåkning"].map((group) => (
            <div key={group}>
              <h2>{group.toUpperCase()}</h2>
              {NAV.filter((item) => item.group === group).map((item) => (
                <button
                  key={item.id}
                  aria-current={view === item.id && !symbol ? "page" : undefined}
                  onClick={() => {
                    setView(item.id);
                    setSymbol(null);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <main className="main">
          {error ? <p className="error">{error}</p> : null}
          <div className="sample">
            Beholdningen følger tallene du har lagt inn. Avkastningen oppdateres med siste kurs mens appen er åpen.
          </div>

          {symbol && instrument ? (
            <Instrument
              quote={instrument.quote}
              chart={instrument.chart}
              period={period}
              setPeriod={setPeriod}
              holding={holding}
              hide={hide}
              watched={watched}
              lists={state.watchlists}
              onBack={() => setSymbol(null)}
              onBuy={() => setDialog({ type: "trade", side: "buy", symbol, name: instrument.quote.name })}
              onSell={() => setDialog({ type: "trade", side: "sell", symbol, name: instrument.quote.name })}
              onWatch={async (id) => {
                await api("/api/watch", {
                  method: "POST",
                  body: JSON.stringify({ action: "add", listId: id, symbol, name: instrument.quote.name }),
                });
                await refresh();
              }}
              onUnwatch={async () => {
                for (const list of state.watchlists) {
                  if (list.items.some((item) => item.symbol === symbol)) {
                    await api("/api/watch", {
                      method: "POST",
                      body: JSON.stringify({ action: "remove", listId: list.id, symbol }),
                    });
                  }
                }
                await refresh();
              }}
            />
          ) : null}

          {!symbol && view === "oversikt" ? (
            <>
              <section className="hero">
                <div>
                  <p className="kicker">Egenkapital (NOK)</p>
                  <p className="equity">
                    {money(equity, hide)}
                    <span>kr</span>
                  </p>
                  <p className={`delta ${tone(day)}`}>
                    I dag {pct(dayPct)} ({signedMoney(day, hide)} kr)
                  </p>
                  {index ? (
                    <p className="muted">
                      Hovedindeksen {pct(index.changePercent)}
                      {dayPct >= index.changePercent ? " · Du ligger foran indeksen i dag" : " · Indeksen ligger foran i dag"}
                    </p>
                  ) : null}
                </div>
                <div className="stats">
                  <div className="stat">
                    <span>Markedsverdi</span>
                    <strong>{money(marketValue, hide)} kr</strong>
                  </div>
                  <div className="stat">
                    <span>Tilgjengelig for handel</span>
                    <strong>{money(state.account.cash, hide)} kr</strong>
                  </div>
                  <div className="stat">
                    <span>Urealisert avkastning</span>
                    <strong className={tone(rows.reduce((s, r) => s + r.pnl, 0))}>
                      {signedMoney(rows.reduce((s, r) => s + r.pnl, 0), hide)} kr
                    </strong>
                  </div>
                  <div className="stat">
                    <span>Mottatt utbytte</span>
                    <strong>{money(rows.reduce((s, r) => s + r.dividend, 0), hide)} kr</strong>
                  </div>
                  <div className="row-actions" style={{ justifyContent: "flex-start", marginTop: 8 }}>
                    <button className="pill ghost" onClick={() => setDialog({ type: "cash", side: "buy" })}>
                      Innskudd
                    </button>
                    <button className="pill ghost" onClick={() => setDialog({ type: "holding" })}>
                      Registrer beholdning
                    </button>
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-h">
                  <h2>Utvikling</h2>
                  <div className="periods">
                    {PERIODS.map((p) => (
                      <button key={p.id} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="panel-b">
                  <Chart points={history.portfolio} compare={normalizeCompare(history.portfolio, history.index)} />
                  <p className="muted">Turkis/rosa: porteføljen med dagens beholdning. Grå: Hovedindeksen.</p>
                </div>
              </section>

              <div className="split">
                <section className="panel">
                  <div className="panel-h">
                    <h2>Beholdning</h2>
                    <button className="pill ghost" onClick={() => setView("beholdning")}>
                      Vis alle
                    </button>
                  </div>
                  <HoldingsTable rows={rows} hide={hide} onOpen={openSymbol} compact />
                </section>
                <section className="panel">
                <div className="panel-h">
                  <h2>Mine lister</h2>
                  <button className="pill ghost" onClick={() => setView("lister")}>
                    Åpne
                  </button>
                </div>
                <WatchTable
                  items={(state.watchlists.find((list) => list.name === "Mine aksjer") ?? state.watchlists[0])?.items ?? []}
                  quotes={state.quotes}
                  onOpen={openSymbol}
                />
                </section>
              </div>
            </>
          ) : null}

          {!symbol && view === "beholdning" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Beholdning</h2>
                <div className="row-actions">
                  <button className="pill ghost" onClick={() => setDialog({ type: "holding" })}>
                    Registrer
                  </button>
                  <button className="pill buy" onClick={() => setDialog({ type: "trade", side: "buy" })}>
                    Kjøp
                  </button>
                </div>
              </div>
              <HoldingsTable
                rows={rows}
                hide={hide}
                onOpen={openSymbol}
                onBuy={(s, name) => setDialog({ type: "trade", side: "buy", symbol: s, name })}
                onSell={(s, name) => setDialog({ type: "trade", side: "sell", symbol: s, name })}
              />
            </section>
          ) : null}

          {!symbol && view === "lister" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Mine lister</h2>
                <button className="pill ghost" onClick={() => setDialog({ type: "list" })}>
                  Ny liste
                </button>
              </div>
              <div className="panel-b">
                <div className="tabs">
                  {state.watchlists.map((list) => (
                    <button key={list.id} aria-pressed={activeList?.id === list.id} onClick={() => setListId(list.id)}>
                      {list.name}
                    </button>
                  ))}
                </div>
                {activeList ? (
                  <>
                    <div className="row-actions" style={{ justifyContent: "flex-start", marginBottom: 10 }}>
                      <button className="pill ghost" onClick={() => setDialog({ type: "watch", name: activeList.id })}>
                        Legg til aksje
                      </button>
                      <button
                        className="pill ghost"
                        onClick={() => setDialog({ type: "rename", name: activeList.name, symbol: activeList.id })}
                      >
                        Gi nytt navn
                      </button>
                      <button
                        className="pill ghost"
                        onClick={async () => {
                          await api("/api/watch", {
                            method: "POST",
                            body: JSON.stringify({ action: "delete", listId: activeList.id }),
                          });
                          setListId(null);
                          await load();
                        }}
                      >
                        Slett liste
                      </button>
                    </div>
                    <WatchTable
                      items={activeList.items}
                      quotes={state.quotes}
                      onOpen={openSymbol}
                      onRemove={async (s) => {
                        await api("/api/watch", {
                          method: "POST",
                          body: JSON.stringify({ action: "remove", listId: activeList.id, symbol: s }),
                        });
                        await load();
                      }}
                    />
                  </>
                ) : (
                  <div className="empty">Ingen lister ennå. Lag en følgeliste for aksjene du vil følge med på.</div>
                )}
              </div>
            </section>
          ) : null}

          {!symbol && view === "utbytte" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Utbytte</h2>
                <button className="pill ghost" onClick={() => setDialog({ type: "dividend" })}>
                  Registrer utbytte
                </button>
              </div>
              <div className="phone-cards">
                {rows.map((row) => (
                  <button key={row.symbol} className="stock-card" onClick={() => openSymbol(row.symbol)}>
                    <span className="stock-card-top">
                      <span>
                        <strong>{row.name}</strong>
                        <small>{row.symbol}</small>
                      </span>
                      <span>{money(row.dividend, hide)} kr</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="desk-table">
                <table>
                  <thead>
                    <tr>
                      <th>Navn</th>
                      <th>Mottatt utbytte</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.symbol} onClick={() => openSymbol(row.symbol)}>
                        <td>
                          <div className="namecell">
                            <strong>{row.name}</strong>
                            <small>{row.symbol}</small>
                          </div>
                        </td>
                        <td>{money(row.dividend, hide)} kr</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {state.transactions.filter((tx) => tx.kind === "dividend").length === 0 ? (
                <div className="empty">Ingen utbytter registrert ennå. Legg inn beløpet når det kommer inn på kontoen.</div>
              ) : null}
            </section>
          ) : null}

          {!symbol && view === "assistent" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Assistent</h2>
              </div>
              <div className="panel-b chat">
                {chat.map((line, index) => (
                  <p key={index} className={line.role === "you" ? "bubble you" : "bubble"}>
                    {line.text}
                  </p>
                ))}
                <form
                  className="chat-form"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const message = draft.trim();
                    if (!message || chatBusy) return;
                    setDraft("");
                    setChat((lines) => [...lines, { role: "you", text: message }]);
                    setChatBusy(true);
                    try {
                      const data = await api<{ reply: string }>("/api/assistant", {
                        method: "POST",
                        body: JSON.stringify({ message }),
                      });
                      setChat((lines) => [...lines, { role: "app", text: data.reply }]);
                      await load();
                    } catch (err) {
                      setChat((lines) => [
                        ...lines,
                        { role: "app", text: err instanceof Error ? err.message : "Kunne ikke oppdatere." },
                      ]);
                    } finally {
                      setChatBusy(false);
                    }
                  }}
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Skriv en endring"
                    aria-label="Melding til assistenten"
                  />
                  <button className="pill buy" disabled={chatBusy}>
                    Send
                  </button>
                </form>
              </div>
            </section>
          ) : null}

          {!symbol && view === "transaksjoner" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Transaksjoner</h2>
              </div>
              <div className="phone-cards">
                {state.transactions.map((tx) => (
                  <button key={tx.id} className="stock-card" onClick={() => tx.symbol && openSymbol(tx.symbol)}>
                    <span className="stock-card-top">
                      <span>
                        <strong>{labelKind(tx.kind)}</strong>
                        <small>
                          {tx.name ?? "Konto"} · {when(tx.created_at)}
                        </small>
                      </span>
                      <span className={tone(tx.amount)}>{signedMoney(tx.amount, hide)}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="desk-table">
              <table>
                <thead>
                  <tr>
                    <th>Tid</th>
                    <th>Type</th>
                    <th>Navn</th>
                    <th>Antall</th>
                    <th>Kurs</th>
                    <th>Beløp</th>
                  </tr>
                </thead>
                <tbody>
                  {state.transactions.map((tx) => (
                    <tr key={tx.id} onClick={() => tx.symbol && openSymbol(tx.symbol)}>
                      <td>{when(tx.created_at)}</td>
                      <td>{labelKind(tx.kind)}</td>
                      <td>{tx.name ?? "Konto"}</td>
                      <td>{tx.quantity != null ? qty(tx.quantity) : "–"}</td>
                      <td>{tx.price != null ? money(tx.price) : "–"}</td>
                      <td className={tone(tx.amount)}>{signedMoney(tx.amount, hide)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </section>
          ) : null}

          {!symbol && view === "fordeling" ? (
            <section className="panel">
              <div className="panel-h">
                <h2>Fordeling</h2>
              </div>
              <div className="panel-b bars">
                {rows
                  .slice()
                  .sort((a, b) => b.marketValue - a.marketValue)
                  .map((row) => {
                    const share = equity ? (row.marketValue / equity) * 100 : 0;
                    return (
                      <div className="bar-row" key={row.symbol}>
                        <span>{row.name}</span>
                        <div className="track">
                          <div className="fill" style={{ width: `${share}%` }} />
                        </div>
                        <strong>{pct(share).replace("+", "")}</strong>
                      </div>
                    );
                  })}
                <div className="bar-row">
                  <span>Likvider</span>
                  <div className="track">
                    <div className="fill cash" style={{ width: `${equity ? (state.account.cash / equity) * 100 : 0}%` }} />
                  </div>
                  <strong>{pct(equity ? (state.account.cash / equity) * 100 : 0).replace("+", "")}</strong>
                </div>
              </div>
            </section>
          ) : null}
        </main>
      </div>

      <nav className="bottom">
        {(
          [
            ["oversikt", "Oversikt"],
            ["beholdning", "Beholdning"],
            ["lister", "Lister"],
            ["utbytte", "Utbytte"],
            ["assistent", "Assistent"],
          ] as [View, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            aria-current={view === id && !symbol ? "page" : undefined}
            onClick={() => {
              setView(id);
              setSymbol(null);
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {dialog ? (
        <Dialog
          dialog={dialog}
          lists={state.watchlists}
          cash={state.account.cash}
          onClose={() => setDialog(null)}
          onDone={async () => {
            setDialog(null);
            await refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function normalizeCompare(base: { t: number; v: number }[], index: { t: number; v: number }[]) {
  if (base.length < 2 || index.length < 2) return undefined;
  const start = index[0].v || 1;
  const baseStart = base[0].v || 1;
  return index.map((p) => ({ t: p.t, v: (p.v / start) * baseStart }));
}

function labelKind(kind: string) {
  if (kind === "buy") return "Kjøp";
  if (kind === "sell") return "Salg";
  if (kind === "deposit") return "Innskudd";
  if (kind === "withdraw") return "Uttak";
  if (kind === "dividend") return "Utbytte";
  if (kind === "open") return "Registrert";
  return kind;
}

function HoldingsTable({
  rows,
  hide,
  onOpen,
  onBuy,
  onSell,
  compact,
}: {
  rows: Array<Holding & { last: number; marketValue: number; pnl: number; pnlPct: number; dayPct: number; dividend?: number; quote?: Quote }>;
  hide: boolean;
  onOpen: (symbol: string) => void;
  onBuy?: (symbol: string, name: string) => void;
  onSell?: (symbol: string, name: string) => void;
  compact?: boolean;
}) {
  if (rows.length === 0) return <div className="empty">Ingen aksjer i beholdningen ennå.</div>;
  return (
    <>
    <div className="phone-cards">
      {rows.map((row) => (
        <div key={row.symbol} className="stock-card" onClick={() => onOpen(row.symbol)}>
          <div className="stock-card-top">
            <span>
              <strong>{row.name}</strong>
              <small>
                {qty(row.quantity)} stk · {money(row.last)}
              </small>
            </span>
            <span className={tone(row.pnlPct)}>{pct(row.pnlPct)}</span>
          </div>
          <div className="stock-card-meta">
            <span>Verdi {money(row.marketValue, hide)}</span>
            <span>Utbytte {money(row.dividend ?? 0, hide)}</span>
            <span className={tone(row.dayPct)}>I dag {pct(row.dayPct)}</span>
          </div>
          {onBuy ? (
            <div className="row-actions" onClick={(e) => e.stopPropagation()}>
              <button className="pill buy" onClick={() => onBuy(row.symbol, row.name)}>
                Kjøp
              </button>
              <button className="pill sell" onClick={() => onSell?.(row.symbol, row.name)}>
                Selg
              </button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
    <div className="desk-table">
    <table>
      <thead>
        <tr>
          <th>Navn</th>
          <th>Siste</th>
          <th>+/- %</th>
          {!compact ? <th className="hide-sm">Antall</th> : null}
          {!compact ? <th className="hide-sm">GAV</th> : null}
          <th>Verdi</th>
          <th>Avkast.</th>
          <th>Utbytte</th>
          {onBuy ? <th></th> : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.symbol} onClick={() => onOpen(row.symbol)}>
            <td>
              <div className="namecell">
                <strong>{row.name}</strong>
                <small>
                  {qty(row.quantity)} stk · {row.symbol}
                </small>
              </div>
            </td>
            <td>{money(row.last)}</td>
            <td className={tone(row.dayPct)}>{pct(row.dayPct)}</td>
            {!compact ? <td className="hide-sm">{qty(row.quantity)}</td> : null}
            {!compact ? <td className="hide-sm">{money(row.gav)}</td> : null}
            <td>{money(row.marketValue, hide)}</td>
            <td className={tone(row.pnl)}>{pct(row.pnlPct)}</td>
            <td>{money(row.dividend ?? 0, hide)}</td>
            {onBuy ? (
              <td onClick={(e) => e.stopPropagation()}>
                <div className="row-actions">
                  <button className="pill buy" onClick={() => onBuy(row.symbol, row.name)}>
                    Kjøp
                  </button>
                  <button className="pill sell" onClick={() => onSell?.(row.symbol, row.name)}>
                    Selg
                  </button>
                </div>
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
    </div>
    </>
  );
}

function WatchTable({
  items,
  quotes,
  onOpen,
  onRemove,
}: {
  items: { symbol: string; name: string }[];
  quotes: Record<string, Quote>;
  onOpen: (symbol: string) => void;
  onRemove?: (symbol: string) => void;
}) {
  if (items.length === 0) return <div className="empty">Listen er tom. Søk opp en aksje og følg den.</div>;
  return (
    <>
    <div className="phone-cards">
      {items.map((item) => {
        const q = quotes[item.symbol];
        return (
          <div key={item.symbol} className="stock-card" onClick={() => onOpen(item.symbol)}>
            <div className="stock-card-top">
              <span>
                <strong>{item.name}</strong>
                <small>{item.symbol}</small>
              </span>
              <span className={tone(q?.changePercent ?? 0)}>{q ? pct(q.changePercent) : "–"}</span>
            </div>
            <div className="stock-card-meta">
              <span>Siste {q ? money(q.last) : "–"}</span>
              {onRemove ? (
                <button
                  className="pill ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.symbol);
                  }}
                >
                  Fjern
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
    <div className="desk-table">
    <table>
      <thead>
        <tr>
          <th>Navn</th>
          <th>Siste</th>
          <th>+/-</th>
          <th>+/- %</th>
          {onRemove ? <th></th> : null}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const q = quotes[item.symbol];
          return (
            <tr key={item.symbol} onClick={() => onOpen(item.symbol)}>
              <td>
                <div className="namecell">
                  <strong>{item.name}</strong>
                  <small>{item.symbol}</small>
                </div>
              </td>
              <td>{q ? money(q.last) : "–"}</td>
              <td className={tone(q?.change ?? 0)}>{q ? signedMoney(q.change) : "–"}</td>
              <td className={tone(q?.changePercent ?? 0)}>{q ? pct(q.changePercent) : "–"}</td>
              {onRemove ? (
                <td onClick={(e) => e.stopPropagation()}>
                  <button className="pill ghost" onClick={() => onRemove(item.symbol)}>
                    Fjern
                  </button>
                </td>
              ) : null}
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
    </>
  );
}

function Instrument({
  quote,
  chart,
  period,
  setPeriod,
  holding,
  hide,
  watched,
  lists,
  onBack,
  onBuy,
  onSell,
  onWatch,
  onUnwatch,
}: {
  quote: Quote;
  chart: { t: number; v: number }[];
  period: Period;
  setPeriod: (p: Period) => void;
  holding?: Holding & { marketValue: number; pnl: number; pnlPct: number };
  hide: boolean;
  watched: boolean;
  lists: Watchlist[];
  onBack: () => void;
  onBuy: () => void;
  onSell: () => void;
  onWatch: (listId: string) => Promise<void>;
  onUnwatch: () => Promise<void>;
}) {
  const [pick, setPick] = useState(false);
  return (
    <section>
      <button className="pill ghost" onClick={onBack} style={{ marginBottom: 12 }}>
        Tilbake
      </button>
      <div className="instrument-top">
        <div>
          <p className="kicker">
            {quote.symbol} · {quote.exchange}
          </p>
          <h1 style={{ margin: "0 0 6px", fontSize: 28 }}>{quote.name}</h1>
          <p className="price-lg">
            {money(quote.last)} <span className="muted">{quote.currency}</span>
          </p>
          <p className={`delta ${tone(quote.changePercent)}`}>
            {signedMoney(quote.change)} ({pct(quote.changePercent)})
          </p>
        </div>
        <div className="row-actions">
          <button className="pill ghost" onClick={() => (watched ? onUnwatch() : setPick((v) => !v))}>
            {watched ? "Følger" : "Følg"}
          </button>
          <button className="pill buy" onClick={onBuy}>
            Kjøp
          </button>
          <button className="pill sell" onClick={onSell} disabled={!holding}>
            Selg
          </button>
        </div>
      </div>
      {pick ? (
        <div className="panel" style={{ marginBottom: 12 }}>
          <div className="panel-b">
            <p className="kicker">Legg til i liste</p>
            {lists.map((list) => (
              <button
                key={list.id}
                className="pill ghost"
                style={{ marginRight: 8, marginBottom: 8 }}
                onClick={async () => {
                  await onWatch(list.id);
                  setPick(false);
                }}
              >
                {list.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <section className="panel">
        <div className="panel-h">
          <h2>Kurs</h2>
          <div className="periods">
            {PERIODS.map((p) => (
              <button key={p.id} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="panel-b">
          <Chart points={chart} />
        </div>
        <div className="keys">
          <div className="key">
            <span>I dag høy</span>
            <strong>{quote.dayHigh != null ? money(quote.dayHigh) : "–"}</strong>
          </div>
          <div className="key">
            <span>I dag lav</span>
            <strong>{quote.dayLow != null ? money(quote.dayLow) : "–"}</strong>
          </div>
          <div className="key">
            <span>52 uker høy</span>
            <strong>{quote.week52High != null ? money(quote.week52High) : "–"}</strong>
          </div>
          <div className="key">
            <span>52 uker lav</span>
            <strong>{quote.week52Low != null ? money(quote.week52Low) : "–"}</strong>
          </div>
          <div className="key">
            <span>Forrige slutt</span>
            <strong>{money(quote.previousClose)}</strong>
          </div>
          <div className="key">
            <span>Volum</span>
            <strong>{quote.volume != null ? qty(quote.volume) : "–"}</strong>
          </div>
          {holding ? (
            <>
              <div className="key">
                <span>Du eier</span>
                <strong>
                  {qty(holding.quantity)} · GAV {money(holding.gav)}
                </strong>
              </div>
              <div className="key">
                <span>Avkastning</span>
                <strong className={tone(holding.pnl)}>
                  {signedMoney(holding.pnl, hide)} ({pct(holding.pnlPct)})
                </strong>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </section>
  );
}

function Dialog({
  dialog,
  lists,
  cash,
  onClose,
  onDone,
}: {
  dialog: { type: string; symbol?: string; name?: string; side?: "buy" | "sell" };
  lists: Watchlist[];
  cash: number;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [symbol, setSymbol] = useState(dialog.symbol ?? "");
  const [name, setName] = useState(dialog.name ?? "");
  const [quantity, setQuantity] = useState("10");
  const [price, setPrice] = useState("");
  const [gav, setGav] = useState("");
  const [amount, setAmount] = useState("5000");
  const [listName, setListName] = useState(dialog.type === "rename" ? dialog.name ?? "" : "");
  const [listId, setListId] = useState(dialog.name && dialog.type === "watch" ? dialog.name : lists[0]?.id ?? "");
  const [hits, setHits] = useState<{ symbol: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!symbol || dialog.symbol || (dialog.type !== "trade" && dialog.type !== "holding" && dialog.type !== "watch" && dialog.type !== "dividend")) return;
    const handle = setTimeout(() => {
      api<{ hits: { symbol: string; name: string }[] }>(`/api/search?q=${encodeURIComponent(symbol)}`)
        .then((data) => setHits(data.hits))
        .catch(() => setHits([]));
    }, 180);
    return () => clearTimeout(handle);
  }, [symbol, dialog.symbol, dialog.type]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (dialog.type === "trade") {
        await api("/api/trade", {
          method: "POST",
          body: JSON.stringify({
            side: dialog.side,
            symbol,
            name,
            quantity: Number(quantity.replace(",", ".")),
            price: price ? Number(price.replace(",", ".")) : undefined,
          }),
        });
      } else if (dialog.type === "holding") {
        await api("/api/holding", {
          method: "POST",
          body: JSON.stringify({
            symbol,
            name,
            quantity: Number(quantity.replace(",", ".")),
            gav: Number((gav || price).replace(",", ".")),
          }),
        });
      } else if (dialog.type === "cash") {
        await api("/api/cash", {
          method: "POST",
          body: JSON.stringify({ kind: "deposit", amount: Number(amount.replace(",", ".")) }),
        });
      } else if (dialog.type === "dividend") {
        await api("/api/dividend", {
          method: "POST",
          body: JSON.stringify({
            symbol,
            name,
            amount: Number(amount.replace(",", ".")),
          }),
        });
      } else if (dialog.type === "list") {
        await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "create", name: listName }) });
      } else if (dialog.type === "rename") {
        await api("/api/watch", {
          method: "POST",
          body: JSON.stringify({ action: "rename", listId: dialog.symbol, name: listName }),
        });
      } else if (dialog.type === "watch") {
        await api("/api/watch", {
          method: "POST",
          body: JSON.stringify({ action: "add", listId, symbol, name }),
        });
      }
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noe gikk galt.");
    } finally {
      setBusy(false);
    }
  }

  const title =
    dialog.type === "trade"
      ? dialog.side === "sell"
        ? "Selg"
        : "Kjøp"
      : dialog.type === "holding"
        ? "Registrer beholdning"
        : dialog.type === "cash"
          ? "Innskudd"
          : dialog.type === "dividend"
            ? "Registrer utbytte"
          : dialog.type === "list"
            ? "Ny liste"
            : dialog.type === "rename"
              ? "Gi nytt navn"
              : "Følg aksje";

  return (
    <div className="dialog-back" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {error ? <p className="error">{error}</p> : null}
        {dialog.type === "trade" || dialog.type === "holding" || dialog.type === "watch" || dialog.type === "dividend" ? (
          <>
            <div className="field">
              <label>Aksje</label>
              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="EQNR.OL"
                disabled={Boolean(dialog.symbol)}
              />
            </div>
            {hits.length > 0 && !dialog.symbol ? (
              <div className="hits" style={{ position: "relative", top: 0, marginBottom: 10, maxHeight: 180 }}>
                {hits.slice(0, 6).map((hit) => (
                  <button
                    key={hit.symbol}
                    className="hit"
                    onClick={() => {
                      setSymbol(hit.symbol);
                      setName(hit.name);
                      setHits([]);
                    }}
                  >
                    <span>
                      {hit.name} <small>{hit.symbol}</small>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
        {dialog.type === "trade" || dialog.type === "holding" ? (
          <div className="field">
            <label>Antall</label>
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
        ) : null}
        {dialog.type === "trade" ? (
          <div className="field">
            <label>Kurs (tomt = siste kurs)</label>
            <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Siste" />
          </div>
        ) : null}
        {dialog.type === "holding" ? (
          <div className="field">
            <label>GAV</label>
            <input value={gav} onChange={(e) => setGav(e.target.value)} />
          </div>
        ) : null}
        {dialog.type === "cash" || dialog.type === "dividend" ? (
          <div className="field">
            <label>{dialog.type === "dividend" ? "Utbytte i kroner" : `Beløp (tilgjengelig ${money(cash)} kr)`}</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        ) : null}
        {dialog.type === "list" || dialog.type === "rename" ? (
          <div className="field">
            <label>Navn</label>
            <input value={listName} onChange={(e) => setListName(e.target.value)} />
          </div>
        ) : null}
        {dialog.type === "watch" ? (
          <div className="field">
            <label>Liste</label>
            <select value={listId} onChange={(e) => setListId(e.target.value)}>
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="dialog-actions">
          <button className="pill ghost" onClick={onClose}>
            Avbryt
          </button>
          <button className={`pill ${dialog.side === "sell" ? "sell" : "buy"}`} disabled={busy} onClick={submit}>
            Lagre
          </button>
        </div>
      </div>
    </div>
  );
}
