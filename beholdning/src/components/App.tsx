"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chart, RangeBrush, type Point } from "./Chart";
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

type Holding = { symbol: string; name: string; quantity: number; gav: number; bought_on: string | null };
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
type NewsItem = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  published: number;
  symbol: string;
  name: string;
  relevance?: number;
  why?: string;
};
type AskContext = { kind: string; title: string; detail: string; symbol?: string };
type Profile = {
  quote: Quote;
  chart: Point[];
  news: NewsItem[];
  book: {
    levels: {
      bidOrders: number | null;
      bidShares: number | null;
      bid: number | null;
      ask: number | null;
      askShares: number | null;
      askOrders: number | null;
    }[];
    updated: string | null;
    source: string;
  };
  analyst: {
    recommendation: string | null;
    analysts: number | null;
    targetMean: number | null;
    targetHigh: number | null;
    targetLow: number | null;
    trend: { period: string; strongBuy: number; buy: number; hold: number; sell: number; strongSell: number }[];
  } | null;
  keys: {
    marketCap: number | null;
    pe: number | null;
    pb: number | null;
    eps: number | null;
    dividendYield: number | null;
    dividendRate: number | null;
    beta: number | null;
    open: number | null;
    previousClose: number | null;
    earningsDate: string | null;
    exDividendDate: string | null;
    sector: string | null;
    industry: string | null;
    description: string | null;
    website: string | null;
    employees: number | null;
    city: string | null;
    country: string | null;
  } | null;
};

type View = "oversikt" | "beholdning" | "lister" | "nyheter" | "notater" | "utbytte" | "transaksjoner" | "fordeling" | "assistent";
type Note = { id: string; title: string; body: string; updated_at: string };
type Period = "1d" | "1w" | "1m" | "3m" | "6m" | "ytd" | "1y" | "3y" | "5y" | "max";
type StockTab = "oversikt" | "graf" | "dybde" | "nyheter" | "analytikere" | "nokkel";

const PERIODS: { id: Period; label: string }[] = [
  { id: "1d", label: "Dag" },
  { id: "1w", label: "1 uke" },
  { id: "1m", label: "1 mnd" },
  { id: "3m", label: "3 mnd" },
  { id: "6m", label: "6 mnd" },
  { id: "ytd", label: "I år" },
  { id: "1y", label: "1 år" },
  { id: "3y", label: "3 år" },
  { id: "5y", label: "5 år" },
  { id: "max", label: "Maks" },
];

const NAV: { id: View; label: string }[] = [
  { id: "oversikt", label: "Oversikt" },
  { id: "beholdning", label: "Beholdning" },
  { id: "lister", label: "Lister" },
  { id: "nyheter", label: "Nyheter" },
  { id: "notater", label: "Notater" },
  { id: "utbytte", label: "Utbytte" },
  { id: "transaksjoner", label: "Transaksjoner" },
  { id: "fordeling", label: "Fordeling" },
  { id: "assistent", label: "Assistent" },
];

function SectionIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    oversikt: "M3 3h5v5H3zm7 0h5v5h-5zM3 10h5v5H3zm7 0h5v5h-5z",
    beholdning: "M3 6h12v9H3zm2-2h8v2H5z",
    lister: "M4 4h2v2H4zm4 0h8v2H8zM4 8h2v2H4zm4 0h8v2H8zM4 12h2v2H4zm4 0h8v2H8z",
    nyheter: "M3 4h12v11H3zm2 2v2h8V6zm0 4v1h8v-1zm0 3v1h5v-1z",
    notater: "M5 3h8l2 2v11H5zm2 4h6v1H7zm0 3h6v1H7z",
    utbytte: "M9 2a7 7 0 1 0 0 14A7 7 0 0 0 9 2zm0 2v2m0 6v2M7 8h4",
    transaksjoner: "M4 6h8l-2-2m2 2-2 2M14 12H6l2-2m-2 2 2 2",
    fordeling: "M9 2v7h7A7 7 0 0 0 9 2zm-1 1.2A7 7 0 1 0 15.8 10H8z",
    assistent: "M3 4h12v8H8l-3 3v-3H3z",
    graf: "M3 14V8h2v6zm4 0V4h2v10zm4 0V6h2v8z",
    dybde: "M3 4h5v2H3zm0 4h8v2H3zm0 4h4v2H3zm9-8h3v2h-3zm-2 4h5v2h-5zm2 4h3v2h-3z",
    analytikere: "M9 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM4 15c0-3 2.2-5 5-5s5 2 5 5",
    nokkel: "M4 5h10v2H4zm0 4h10v2H4zm0 4h6v2H4z",
  };
  const stroke = name === "utbytte" || name === "transaksjoner" || name === "analytikere";
  return (
    <svg className="section-icon" viewBox="0 0 18 18" aria-hidden="true">
      <path d={paths[name] ?? paths.oversikt} fill={stroke ? "none" : "currentColor"} stroke={stroke ? "currentColor" : "none"} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChatText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, index) => {
        const marked = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
        const href = marked?.[2] ?? (/^https?:\/\//.test(part) ? part : "");
        if (!href) return <span key={index}>{part}</span>;
        let label = marked?.[1] ?? href;
        if (!marked) {
          try {
            label = new URL(href).hostname.replace(/^www\./, "");
          } catch {
            label = href;
          }
        }
        return (
          <a key={index} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        );
      })}
    </>
  );
}

const STOCK_TABS: { id: StockTab; label: string }[] = [
  { id: "oversikt", label: "Oversikt" },
  { id: "graf", label: "Graf" },
  { id: "dybde", label: "Ordredybde" },
  { id: "nyheter", label: "Nyheter" },
  { id: "analytikere", label: "Analytikere" },
  { id: "nokkel", label: "Nøkkeltall" },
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

function periodStart(period: Period, since = 0): number {
  const now = Date.now();
  const day = 86_400_000;
  if (period === "1d") return now - day;
  if (period === "1w") return now - 7 * day;
  if (period === "1m") return now - 31 * day;
  if (period === "3m") return now - 93 * day;
  if (period === "6m") return now - 186 * day;
  if (period === "ytd") return new Date(new Date().getFullYear(), 0, 1).getTime();
  if (period === "1y") return now - 366 * day;
  if (period === "3y") return now - 3 * 366 * day;
  if (period === "5y") return now - 5 * 366 * day;
  return since;
}

function boughtLabel(value: string | null | undefined) {
  if (!value) return null;
  return new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function heldFor(value: string | null | undefined) {
  if (!value) return null;
  const start = new Date(`${value}T12:00:00`);
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  if (months < 1) return "under en måned";
  if (months < 12) return `${months} md`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest ? `${years} år ${rest} md` : `${years} år`;
}

function Logo({ symbol, name }: { symbol: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="logo fallback">{name.slice(0, 1)}</span>;
  return (
    <img
      className="logo"
      src={`/api/logo?symbol=${encodeURIComponent(symbol)}`}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

function PeriodBar({
  period,
  custom,
  onPeriod,
}: {
  period: Period;
  custom: boolean;
  onPeriod: (period: Period) => void;
}) {
  return (
    <div className="periods">
      {PERIODS.map((item) => (
        <button key={item.id} aria-pressed={!custom && period === item.id} onClick={() => onPeriod(item.id)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [view, setView] = useState<View>("oversikt");
  const [symbol, setSymbol] = useState<string | null>(null);
  const [stockTab, setStockTab] = useState<StockTab>("oversikt");
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<{ symbol: string; name: string; exchange: string }[]>([]);
  const [period, setPeriod] = useState<Period>("1m");
  const [txPeriod, setTxPeriod] = useState<Period>("max");
  const [range, setRange] = useState<{ from: number; to: number } | null>(null);
  const [history, setHistory] = useState<{ portfolio: Point[]; index: Point[] }>({ portfolio: [], index: [] });
  const [brush, setBrush] = useState<Point[]>([]);
  const [returns, setReturns] = useState<Record<string, number>>({});
  const [news, setNews] = useState<NewsItem[]>([]);
  const [instrument, setInstrument] = useState<{ quote: Quote; chart: Point[] } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [chat, setChat] = useState<{ role: "you" | "app"; text: string }[]>([]);
  const [askContext, setAskContext] = useState<AskContext | null>(null);
  const [newsSort, setNewsSort] = useState<"time" | "relevance">("time");
  const [rankedNews, setRankedNews] = useState<NewsItem[] | null>(null);
  const [sortBusy, setSortBusy] = useState(false);
  const [newsScope, setNewsScope] = useState<"stocks" | "world">("stocks");
  const [worldNews, setWorldNews] = useState<NewsItem[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [threads, setThreads] = useState<{ id: string; title: string }[]>([]);
  const [draft, setDraft] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatMenu, setChatMenu] = useState(false);
  const chatEnd = useRef<HTMLDivElement | null>(null);
  const [dialog, setDialog] = useState<null | { type: string; symbol?: string; name?: string }>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [noteBody, setNoteBody] = useState("");
  const [noteMenu, setNoteMenu] = useState(false);
  const [noteName, setNoteName] = useState("");

  useEffect(() => {
    if (view !== "notater") return;
    api<{ notes: Note[] }>("/api/notes")
      .then((data) => {
        setNotes(data.notes);
        setNoteId((current) => current ?? data.notes[0]?.id ?? null);
      })
      .catch(() => undefined);
  }, [view]);

  useEffect(() => {
    const note = notes.find((item) => item.id === noteId);
    setNoteBody(note?.body ?? "");
    // Only reload the text when the open note changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  const hide = state?.account.hide_balances ?? false;
  const windowQuery = range ? `from=${Math.round(range.from)}&to=${Math.round(range.to)}` : `period=${period}`;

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
    api<{ threadId: string | null; threads: { id: string; title: string }[]; messages: { role: "you" | "app"; text: string }[] }>("/api/assistant")
      .then((data) => {
        setThreadId(data.threadId);
        setThreads(data.threads);
        if (data.messages.length) setChat(data.messages);
      })
      .catch(() => undefined);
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
    chatEnd.current?.scrollIntoView({ block: "end" });
  }, [chat, chatBusy, view]);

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
    api<{ portfolio: Point[]; index: Point[] }>(`/api/history?${windowQuery}`)
      .then(setHistory)
      .catch(() => setHistory({ portfolio: [], index: [] }));
    api<{ returns: Record<string, number> }>(`/api/returns?${windowQuery}`)
      .then((data) => setReturns(data.returns))
      .catch(() => setReturns({}));
    api<{ items: NewsItem[] }>(`/api/news?${windowQuery}`)
      .then((data) => setNews(data.items))
      .catch(() => setNews([]));
    api<{ items: NewsItem[] }>(`/api/news?scope=world&${windowQuery}`)
      .then((data) => setWorldNews(data.items))
      .catch(() => setWorldNews([]));
  }, [windowQuery, state?.holdings.length]);

  useEffect(() => {
    api<{ portfolio: Point[] }>("/api/history?period=max")
      .then((data) => setBrush(data.portfolio))
      .catch(() => setBrush([]));
  }, [state?.holdings.length]);

  useEffect(() => {
    if (!symbol) {
      setInstrument(null);
      setProfile(null);
      return;
    }
    api<{ quote: Quote; chart: Point[] }>(`/api/instrument?symbol=${encodeURIComponent(symbol)}&${windowQuery}`)
      .then(setInstrument)
      .catch((err: Error) => setError(err.message));
    api<Profile>(`/api/profile?symbol=${encodeURIComponent(symbol)}`)
      .then(setProfile)
      .catch(() => setProfile(null));
  }, [symbol, windowQuery]);

  useEffect(() => {
    if (!symbol || stockTab !== "dybde") return;
    const timer = window.setInterval(() => {
      api<Profile>(`/api/profile?symbol=${encodeURIComponent(symbol)}`)
        .then(setProfile)
        .catch(() => undefined);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [symbol, stockTab]);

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
        periodPct: returns[h.symbol] ?? null,
        dividend: state.dividends?.[h.symbol] ?? 0,
      };
    });
  }, [state, returns]);

  const marketValue = rows.reduce((sum, r) => sum + r.marketValue, 0);
  const equity = marketValue + (state?.account.cash ?? 0);
  const day = rows.reduce((sum, r) => sum + r.day, 0);
  const dayPct = equity - day ? (day / (equity - day)) * 100 : 0;
  const index = state?.quotes["OSEBX.OL"];
  const firstBought = Math.min(
    ...rows.map((row) => (row.bought_on ? Date.parse(`${row.bought_on}T00:00:00+01:00`) : Number.POSITIVE_INFINITY)),
  );
  const since = Number.isFinite(firstBought) ? firstBought : 0;
  const brushFrom = range?.from ?? Math.max(brush[0]?.t ?? 0, periodStart(period, since) || (brush[0]?.t ?? 0));
  const brushTo = range?.to ?? (brush[brush.length - 1]?.t ?? Date.now());

  function openSymbol(next: string) {
    setSymbol(next);
    setStockTab("oversikt");
    setQuery("");
    setHits([]);
  }

  function choosePeriod(next: Period) {
    setPeriod(next);
    setRange(null);
  }

  function startAsk(context: AskContext) {
    setAskContext(context);
    setThreadId(null);
    setChat([]);
    setDraft("");
    setSymbol(null);
    setView("assistent");
  }

  async function sendChat(message: string) {
    const text = message.trim() || (askContext ? "Les denne saken og forklar hva den betyr for aksjene mine." : "");
    if (!text || chatBusy) return;
    const history = chat;
    setDraft("");
    setChat((lines) => [...lines, { role: "you", text }]);
    setChatBusy(true);
    try {
      const data = await api<{ reply: string; threadId: string; threads: { id: string; title: string }[] }>("/api/assistant", {
        method: "POST",
        body: JSON.stringify({ message: text, history, context: askContext, threadId }),
      });
      setThreadId(data.threadId);
      setThreads(data.threads);
      setChat((lines) => [...lines, { role: "app", text: data.reply }]);
      await load();
    } catch (err) {
      setChat((lines) => [...lines, { role: "app", text: err instanceof Error ? err.message : "Kunne ikke svare." }]);
    } finally {
      setChatBusy(false);
    }
  }

  async function sortByRelevance(items: NewsItem[]) {
    setSortBusy(true);
    try {
      const data = await api<{ items: NewsItem[] }>("/api/news/rank", { method: "POST", body: JSON.stringify({ items }) });
      setRankedNews(data.items);
      setNewsSort("relevance");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke sortere nyhetene.");
    } finally {
      setSortBusy(false);
    }
  }

  async function refresh() {
    await load();
  }

  const visibleNews = useMemo(() => {
    if (!symbol) return news;
    if (!profile) return [];
    const start = range?.from ?? periodStart(period, since);
    const end = range?.to ?? Date.now() + 60_000;
    const filtered = profile.news.filter((item) => item.published >= start && item.published <= end);
    if (newsSort !== "relevance" || !rankedNews) return filtered;
    const order = new Map(rankedNews.map((item, index) => [item.id, index]));
    return filtered
      .map((item) => rankedNews.find((ranked) => ranked.id === item.id) ?? item)
      .sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
  }, [symbol, profile, news, period, range, since, newsSort, rankedNews]);

  const activeNews = newsScope === "world" ? worldNews : news;
  const shownNews = newsSort === "relevance" && rankedNews ? rankedNews : activeNews;

  useEffect(() => {
    setNewsSort("time");
    setRankedNews(null);
  }, [view, symbol, windowQuery]);

  const visibleTx = useMemo(() => {
    if (!state) return [];
    const start = periodStart(txPeriod, since);
    const end = Date.now() + 60_000;
    return state.transactions.filter((tx) => {
      const t = new Date(tx.created_at).getTime();
      return t >= start && t <= end;
    });
  }, [state, txPeriod, since]);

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
  const watched = symbol ? state.watchlists.some((list) => list.items.some((item) => item.symbol === symbol)) : false;
  const activeList = state.watchlists.find((list) => list.id === listId) ?? state.watchlists[0];
  const quote = instrument?.quote ?? profile?.quote;

  return (
    <div className={view === "assistent" && !symbol ? "app chat-mode" : "app"}>
      <header className="top">
        <button
          className="brand"
          onClick={() => {
            setView("oversikt");
            setSymbol(null);
          }}
        >
          <span className="mark">B</span> Beholdning
        </button>
        <div className="search">
          <span className="glass">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Søk etter aksje"
            aria-label="Søk"
          />
          {hits.length > 0 ? (
            <div className="hits">
              {hits.map((hit) => (
                <button key={hit.symbol} className="hit" onClick={() => openSymbol(hit.symbol)}>
                  <Logo symbol={hit.symbol} name={hit.name} />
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
          <button className="text-btn" onClick={() => api("/api/account", { method: "POST", body: JSON.stringify({ hide: !hide }) }).then(load)}>
            {hide ? "Vis beløp" : "Skjul beløp"}
          </button>
          <button className="text-btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Mørk" : "Lys"}
          </button>
        </div>
      </header>

      <nav className="sections" aria-label="Seksjoner">
        {NAV.map((item) => (
          <button
            key={item.id}
            aria-current={view === item.id && !symbol ? "page" : undefined}
            onClick={() => {
              setView(item.id);
              setSymbol(null);
            }}
          >
            <SectionIcon name={item.id} />
            {item.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {error ? <p className="error">{error}</p> : null}

        {symbol && quote ? (
          <Instrument
            quote={quote}
            chart={instrument?.chart ?? []}
            brush={profile?.chart ?? []}
            profile={profile}
            tab={stockTab}
            setTab={setStockTab}
            period={period}
            custom={Boolean(range)}
            range={range}
            onPeriod={choosePeriod}
            onRange={(from, to) => setRange({ from, to })}
            news={visibleNews}
            holding={holding}
            hide={hide}
            watched={watched}
            lists={state.watchlists}
            periodPct={returns[symbol] ?? null}
            onAsk={startAsk}
            newsSort={newsSort}
            sortBusy={sortBusy}
            onSortNews={() => {
              if (newsSort === "relevance") {
                setNewsSort("time");
                setRankedNews(null);
                return;
              }
              void sortByRelevance(visibleNews);
            }}
            onBack={() => setSymbol(null)}
            onWatch={async (id) => {
              await api("/api/watch", {
                method: "POST",
                body: JSON.stringify({ action: "add", listId: id, symbol, name: quote.name }),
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
                <p className="kicker">Egenkapital</p>
                <p className="equity">
                  {money(equity, hide)}
                  <span>NOK</span>
                </p>
                <p className={`delta ${tone(day)}`}>
                  I dag {pct(dayPct)} ({signedMoney(day, hide)})
                </p>
                {index ? <p className="muted">Hovedindeksen {pct(index.changePercent)}</p> : null}
              </div>
              <div className="stats">
                <div className="stat">
                  <span>Markedsverdi</span>
                  <strong>{money(marketValue, hide)}</strong>
                  <AskButton onAsk={startAsk} context={{ kind: "tall", title: "Markedsverdi", detail: `Markedsverdien er ${money(marketValue)}.` }} />
                </div>
                <div className="stat">
                  <span>Tilgjengelig</span>
                  <strong>{money(state.account.cash, hide)}</strong>
                  <AskButton onAsk={startAsk} context={{ kind: "konto", title: "Tilgjengelig", detail: `Tilgjengelig for handel er ${money(state.account.cash)}.` }} />
                </div>
                <div className="stat">
                  <span>Urealisert</span>
                  <strong className={tone(rows.reduce((s, r) => s + r.pnl, 0))}>{signedMoney(rows.reduce((s, r) => s + r.pnl, 0), hide)}</strong>
                  <AskButton onAsk={startAsk} context={{ kind: "tall", title: "Urealisert resultat", detail: `Urealisert resultat er ${signedMoney(rows.reduce((s, r) => s + r.pnl, 0))}.` }} />
                </div>
                <div className="stat">
                  <span>Utbytte</span>
                  <strong>{money(rows.reduce((s, r) => s + r.dividend, 0), hide)}</strong>
                  <AskButton onAsk={startAsk} context={{ kind: "tall", title: "Utbytte", detail: `Registrert utbytte er ${money(rows.reduce((s, r) => s + r.dividend, 0))}.` }} />
                </div>
                <div className="row-actions">
                  <button className="text-btn" onClick={() => setDialog({ type: "cash" })}>
                    Innskudd
                  </button>
                  <button className="text-btn" onClick={() => setDialog({ type: "holding" })}>
                    Registrer beholdning
                  </button>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-h">
                <h2>Utvikling</h2>
                <div className="row-actions start">
                  <AskButton onAsk={startAsk} context={{ kind: "graf", title: "Porteføljens utvikling", detail: `Egenkapital ${money(equity)}. Perioden er valgt i grafen.` }} />
                  <PeriodBar period={period} custom={Boolean(range)} onPeriod={choosePeriod} />
                </div>
              </div>
              <button className="chart-hit" onClick={() => setView("beholdning")}>
                <Chart points={history.portfolio} compare={normalizeCompare(history.portfolio, history.index)} />
              </button>
              <div className="panel-b">
                <RangeBrush points={brush} from={brushFrom} to={brushTo} onChange={(from, to) => setRange({ from, to })} />
                <p className="muted">Porteføljen mot Hovedindeksen. Dra i feltet under grafen for å velge datoer.</p>
              </div>
            </section>

            <div className="split">
              <section className="panel">
                <div className="panel-h">
                  <h2>Beholdning</h2>
                  <button className="text-btn" onClick={() => setView("beholdning")}>
                    Vis alle
                  </button>
                </div>
                <HoldingsTable rows={rows} hide={hide} onOpen={openSymbol} onAsk={startAsk} />
              </section>
              <section className="panel">
                <div className="panel-h">
                  <h2>Nyheter</h2>
                  <button className="text-btn" onClick={() => setView("nyheter")}>
                    Alle
                  </button>
                </div>
                <NewsList items={news.slice(0, 6)} onOpen={openSymbol} onAsk={startAsk} />
              </section>
            </div>
          </>
        ) : null}

        {!symbol && view === "beholdning" ? (
          <section className="panel">
            <div className="panel-h">
              <h2>Beholdning</h2>
              <PeriodBar period={period} custom={Boolean(range)} onPeriod={choosePeriod} />
            </div>
            <div className="panel-b">
              <RangeBrush points={brush} from={brushFrom} to={brushTo} onChange={(from, to) => setRange({ from, to })} />
            </div>
            <HoldingsTable rows={rows} hide={hide} onOpen={openSymbol} onAsk={startAsk} detailed />
            <div className="panel-b">
              <button className="text-btn" onClick={() => setDialog({ type: "holding" })}>
                Registrer beholdning
              </button>
            </div>
          </section>
        ) : null}

        {!symbol && view === "nyheter" ? (
          <section className="panel">
            <div className="panel-h">
              <h2>Nyheter</h2>
              <div className="row-actions start">
                <button
                  className="text-btn"
                  aria-pressed={newsSort === "relevance"}
                  disabled={sortBusy}
                  onClick={() => {
                    if (newsSort === "relevance") {
                      setNewsSort("time");
                      setRankedNews(null);
                      return;
                    }
                    void sortByRelevance(activeNews);
                  }}
                >
                  {sortBusy ? "Sorterer…" : newsSort === "relevance" ? "Nyeste først" : "Sorter etter relevans"}
                </button>
                <PeriodBar period={period} custom={Boolean(range)} onPeriod={choosePeriod} />
              </div>
            </div>
            <div className="panel-b">
              <div className="tabs">
                <button aria-pressed={newsScope === "stocks"} onClick={() => { setNewsScope("stocks"); setNewsSort("time"); setRankedNews(null); }}>
                  Aksjenyheter
                </button>
                <button aria-pressed={newsScope === "world"} onClick={() => { setNewsScope("world"); setNewsSort("time"); setRankedNews(null); }}>
                  Verdensnyheter
                </button>
              </div>
              <RangeBrush points={brush} from={brushFrom} to={brushTo} onChange={(from, to) => setRange({ from, to })} />
              {newsSort === "relevance" ? <p className="sort-note">Sortert etter relevans for aksjene du eier, eierskap, sektor og verdenshendelser.</p> : null}
            </div>
            <NewsList items={shownNews} onOpen={openSymbol} onAsk={startAsk} />
          </section>
        ) : null}

        {!symbol && view === "lister" ? (
          <section className="panel">
            <div className="panel-h">
              <h2>Lister</h2>
              <button className="text-btn" onClick={() => setDialog({ type: "list" })}>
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
              <PeriodBar period={period} custom={Boolean(range)} onPeriod={choosePeriod} />
              {activeList ? (
                <>
                  <div className="row-actions start">
                    <button className="text-btn" onClick={() => setDialog({ type: "watch", name: activeList.id })}>
                      Legg til aksje
                    </button>
                    <button className="text-btn" onClick={() => setDialog({ type: "rename", name: activeList.name, symbol: activeList.id })}>
                      Gi nytt navn
                    </button>
                    <button
                      className="text-btn"
                      onClick={async () => {
                        await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "delete", listId: activeList.id }) });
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
                    returns={returns}
                    onOpen={openSymbol}
                    onAsk={startAsk}
                    onRemove={async (s) => {
                      await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "remove", listId: activeList.id, symbol: s }) });
                      await load();
                    }}
                  />
                </>
              ) : (
                <div className="empty">Ingen lister ennå.</div>
              )}
            </div>
          </section>
        ) : null}

        {!symbol && view === "utbytte" ? (
          <section className="panel">
            <div className="panel-h">
              <h2>Utbytte</h2>
              <button className="text-btn" onClick={() => setDialog({ type: "dividend" })}>
                Registrer utbytte
              </button>
            </div>
            <HoldingsTable rows={rows} hide={hide} onOpen={openSymbol} onAsk={startAsk} dividendOnly />
          </section>
        ) : null}

        {!symbol && view === "assistent" ? (
          <section className={chat.length === 0 && !chatBusy ? "gpt empty" : "gpt"}>
            <aside className={chatMenu ? "gpt-side open" : "gpt-side"}>
              <div className="gpt-side-top">
                <button className="gpt-brand" onClick={() => { setView("oversikt"); setChatMenu(false); }}>
                  Beholdning
                </button>
              </div>
              <button
                className="gpt-new"
                onClick={() => {
                  setAskContext(null);
                  setThreadId(null);
                  setChat([]);
                  setDraft("");
                  setChatMenu(false);
                }}
              >
                Ny chat
              </button>
              <p className="gpt-recents">Chatter</p>
              <div className="gpt-threads">
                {threads.map((thread) => (
                  <button
                    key={thread.id}
                    className={thread.id === threadId ? "gpt-thread active" : "gpt-thread"}
                    onClick={() => {
                      api<{ messages: { role: "you" | "app"; text: string }[] }>(`/api/assistant?thread=${encodeURIComponent(thread.id)}`)
                        .then((data) => {
                          setThreadId(thread.id);
                          setAskContext(null);
                          setChat(data.messages);
                          setChatMenu(false);
                        })
                        .catch(() => undefined);
                    }}
                  >
                    {thread.title}
                  </button>
                ))}
              </div>
            </aside>
            <div className="gpt-main">
              <div className="gpt-bar">
                <button className="gpt-menu" aria-label="Meny" onClick={() => setChatMenu((open) => !open)}>
                  Meny
                </button>
                <button className="gpt-back" onClick={() => setView("oversikt")}>
                  Beholdning
                </button>
              </div>
              <div className="gpt-scroll">
                {chat.length === 0 ? <p className="gpt-empty">Klar når du er.</p> : null}
                {askContext ? <p className="gpt-context">{askContext.title}</p> : null}
                {chat.map((line, index) => (
                  <div key={index} className={line.role === "you" ? "gpt-row you" : "gpt-row"}>
                    <div className={line.role === "you" ? "gpt-msg you" : "gpt-msg"}>
                      <ChatText text={line.text} />
                    </div>
                  </div>
                ))}
                {chatBusy ? <p className="gpt-wait">Skriver…</p> : null}
                <div ref={chatEnd} />
              </div>
              <form
                className="gpt-composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendChat(draft);
                }}
              >
                <textarea
                  value={draft}
                  rows={1}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendChat(draft);
                    }
                  }}
                  placeholder="Spør hva som helst"
                  aria-label="Melding til assistenten"
                />
                <button className="gpt-send" disabled={chatBusy || (!draft.trim() && !askContext)} aria-label="Send">
                  ↑
                </button>
              </form>
              {chat.length === 0 ? (
                <div className="gpt-suggest">
                  {["Gi meg de mest relevante artiklene", "Hva har skjedd med aksjene mine?", "Gå dypere i den viktigste saken"].map((prompt) => (
                    <button key={prompt} type="button" onClick={() => void sendChat(prompt)}>
                      {prompt}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {!symbol && view === "transaksjoner" ? (
          <section className="panel">
            <div className="panel-h">
              <h2>Transaksjoner</h2>
              <PeriodBar period={txPeriod} custom={false} onPeriod={setTxPeriod} />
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
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTx.map((tx) => (
                    <tr key={tx.id} onClick={() => tx.symbol && openSymbol(tx.symbol)}>
                      <td>{when(tx.created_at)}</td>
                      <td>{labelKind(tx.kind)}</td>
                      <td>{tx.name ?? "Konto"}</td>
                      <td>{tx.quantity != null ? qty(tx.quantity) : "–"}</td>
                      <td>{tx.price != null ? money(tx.price) : "–"}</td>
                      <td className={tone(tx.amount)}>{signedMoney(tx.amount, hide)}</td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <AskButton
                          onAsk={startAsk}
                          context={{
                            kind: "transaksjon",
                            title: `${labelKind(tx.kind)} ${tx.name ?? "Konto"}`,
                            detail: `${when(tx.created_at)}. Antall ${tx.quantity ?? "–"}, kurs ${tx.price ?? "–"}, beløp ${tx.amount}.`,
                            symbol: tx.symbol ?? undefined,
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="phone-cards">
              {visibleTx.map((tx) => (
                <div key={tx.id} className="stock-card" onClick={() => tx.symbol && openSymbol(tx.symbol)}>
                  <span className="stock-card-top">
                    <span>
                      <strong>{labelKind(tx.kind)}</strong>
                      <small>
                        {tx.name ?? "Konto"} · {when(tx.created_at)}
                      </small>
                    </span>
                    <span className={tone(tx.amount)}>{signedMoney(tx.amount, hide)}</span>
                  </span>
                  <AskButton
                    onAsk={startAsk}
                    context={{
                      kind: "transaksjon",
                      title: `${labelKind(tx.kind)} ${tx.name ?? "Konto"}`,
                      detail: `${when(tx.created_at)}. Antall ${tx.quantity ?? "–"}, kurs ${tx.price ?? "–"}.`,
                      symbol: tx.symbol ?? undefined,
                    }}
                  />
                </div>
              ))}
            </div>
            {visibleTx.length === 0 ? <div className="empty">Ingen transaksjoner i perioden.</div> : null}
          </section>
        ) : null}

        {!symbol && view === "notater" ? (
          <section className={noteMenu ? "notes-shell creating" : "notes-shell"}>
            <aside className="notes-side">
              <button className="text-btn" onClick={() => { setNoteName(""); setNoteMenu(true); }}>
                Lag ny notat
              </button>
              <div className="notes-list">
                {notes.map((note) => (
                  <button
                    key={note.id}
                    className={note.id === noteId ? "note-link active" : "note-link"}
                    aria-current={note.id === noteId ? "true" : undefined}
                    onClick={() => setNoteId(note.id)}
                  >
                    {note.title}
                  </button>
                ))}
              </div>
            </aside>
            <div className="notes-main">
              {noteId ? (
                <>
                  <h2>{notes.find((note) => note.id === noteId)?.title}</h2>
                  <textarea
                    value={noteBody}
                    aria-label="Notat"
                    onChange={(event) => setNoteBody(event.target.value)}
                    onBlur={() => {
                      if (!noteId) return;
                      api<{ notes: Note[] }>("/api/notes", {
                        method: "POST",
                        body: JSON.stringify({ action: "save", id: noteId, body: noteBody }),
                      })
                        .then((data) => setNotes(data.notes))
                        .catch(() => undefined);
                    }}
                  />
                </>
              ) : (
                <p className="empty">Ingen notater ennå.</p>
              )}
            </div>
            {noteMenu ? (
              <div className="note-scrim">
                <form
                  className="note-menu"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const data = await api<{ note: Note; notes: Note[] }>("/api/notes", {
                      method: "POST",
                      body: JSON.stringify({ action: "create", title: noteName }),
                    });
                    setNotes(data.notes);
                    setNoteId(data.note.id);
                    setNoteBody("");
                    setNoteMenu(false);
                    setNoteName("");
                  }}
                >
                  <input
                    value={noteName}
                    onChange={(event) => setNoteName(event.target.value)}
                    placeholder="gi navn"
                    aria-label="gi navn"
                    autoFocus
                  />
                  <div className="note-menu-actions">
                    <button className="solid-btn" type="submit">
                      {noteName.trim() ? "opprett" : "opprett uten navn"}
                    </button>
                    <button className="text-btn" type="button" onClick={() => { setNoteMenu(false); setNoteName(""); }}>
                      lukk
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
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
                      <button className="bar-name" onClick={() => openSymbol(row.symbol)}>
                        <Logo symbol={row.symbol} name={row.name} />
                        {row.name}
                      </button>
                      <div className="track">
                        <div className="fill" style={{ width: `${share}%` }} />
                      </div>
                      <strong>{pct(share).replace("+", "")}</strong>
                      <AskButton
                        onAsk={startAsk}
                        context={{
                          kind: "aksje",
                          title: row.name,
                          detail: `${row.symbol} utgjør ${share.toFixed(1)} % av porteføljen. ${qty(row.quantity)} stk, verdi ${money(row.marketValue)}.`,
                          symbol: row.symbol,
                        }}
                      />
                    </div>
                  );
                })}
            </div>
          </section>
        ) : null}
      </main>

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

function normalizeCompare(base: Point[], index: Point[]) {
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

function newsWhen(ms: number) {
  if (!ms) return "";
  return new Intl.DateTimeFormat("nb-NO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
}

function AskButton({ context, onAsk }: { context: AskContext; onAsk: (context: AskContext) => void }) {
  return (
    <button
      type="button"
      className="ask-btn"
      onClick={(event) => {
        event.stopPropagation();
        onAsk(context);
      }}
    >
      Spør assistent
    </button>
  );
}

function NewsList({
  items,
  onOpen,
  onAsk,
}: {
  items: NewsItem[];
  onOpen: (symbol: string) => void;
  onAsk: (context: AskContext) => void;
}) {
  if (items.length === 0) return <div className="empty">Ingen nyheter i perioden.</div>;
  return (
    <div className="news-list">
      {items.map((item) => (
        <article key={item.id} className="news-item">
          <button className="news-stock" onClick={() => item.symbol !== "WORLD" && onOpen(item.symbol)}>
            <Logo symbol={item.symbol} name={item.name} />
            <span>{item.name}</span>
          </button>
          <a href={item.url} target="_blank" rel="noreferrer">
            {item.title}
          </a>
          <small className="news-meta">
            <span>
              {item.publisher} · {newsWhen(item.published)}
              {item.relevance != null ? ` · relevans ${Math.round(item.relevance)}` : ""}
            </span>
            <AskButton
              onAsk={onAsk}
              context={{
                kind: "nyhet",
                title: item.title,
                detail: `${item.name} (${item.symbol}). ${item.publisher}. ${item.why ?? ""}`,
                symbol: item.symbol,
              }}
            />
          </small>
          {item.why ? <small>{item.why}</small> : null}
        </article>
      ))}
    </div>
  );
}

function HoldingsTable({
  rows,
  hide,
  onOpen,
  onAsk,
  detailed,
  dividendOnly,
}: {
  rows: Array<Holding & { last: number; marketValue: number; pnl: number; pnlPct: number; dayPct: number; periodPct: number | null; dividend?: number }>;
  hide: boolean;
  onOpen: (symbol: string) => void;
  onAsk: (context: AskContext) => void;
  detailed?: boolean;
  dividendOnly?: boolean;
}) {
  if (rows.length === 0) return <div className="empty">Ingen aksjer i beholdningen ennå.</div>;
  return (
    <>
      <div className="phone-cards">
        {rows.map((row) => (
          <div key={row.symbol} className="stock-card" onClick={() => onOpen(row.symbol)}>
            <span className="stock-card-top">
              <span className="stock-id">
                <Logo symbol={row.symbol} name={row.name} />
                <span>
                  <strong>{row.name}</strong>
                  <small>
                    {qty(row.quantity)} stk · {money(row.last)}
                    {row.bought_on ? ` · kjøpt ${boughtLabel(row.bought_on)}` : ""}
                  </small>
                </span>
              </span>
              <span className={tone(dividendOnly ? row.dividend ?? 0 : row.periodPct ?? row.pnlPct)}>
                {dividendOnly ? `${money(row.dividend ?? 0, hide)}` : row.periodPct != null ? pct(row.periodPct) : pct(row.pnlPct)}
              </span>
            </span>
            <AskButton
              onAsk={onAsk}
              context={{
                kind: "aksje",
                title: row.name,
                detail: `${row.symbol}: ${qty(row.quantity)} stk, siste ${money(row.last)}, GAV ${money(row.gav)}, avkastning ${pct(row.pnlPct)}.`,
                symbol: row.symbol,
              }}
            />
          </div>
        ))}
      </div>
      <div className="desk-table">
        <table>
          <thead>
            <tr>
              <th>Navn</th>
              {dividendOnly ? <th>Utbytte</th> : (
                <>
                  <th>Siste</th>
                  <th>I dag</th>
                  <th>Periode</th>
                  {detailed ? <th>Antall</th> : null}
                  {detailed ? <th>GAV</th> : null}
                  <th>Verdi</th>
                  <th>Avkastning</th>
                </>
              )}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.symbol} onClick={() => onOpen(row.symbol)}>
                <td>
                  <div className="stock-id">
                    <Logo symbol={row.symbol} name={row.name} />
                    <div className="namecell">
                      <strong>{row.name}</strong>
                      <small>
                        {row.symbol}
                        {row.bought_on ? ` · kjøpt ${boughtLabel(row.bought_on)} · ${heldFor(row.bought_on)}` : ""}
                      </small>
                    </div>
                  </div>
                </td>
                {dividendOnly ? <td>{money(row.dividend ?? 0, hide)}</td> : (
                  <>
                    <td>{money(row.last)}</td>
                    <td className={tone(row.dayPct)}>{pct(row.dayPct)}</td>
                    <td className={tone(row.periodPct ?? 0)}>{row.periodPct != null ? pct(row.periodPct) : "–"}</td>
                    {detailed ? <td>{qty(row.quantity)}</td> : null}
                    {detailed ? <td>{money(row.gav)}</td> : null}
                    <td>{money(row.marketValue, hide)}</td>
                    <td className={tone(row.pnl)}>{pct(row.pnlPct)}</td>
                  </>
                )}
                <td onClick={(event) => event.stopPropagation()}>
                  <AskButton
                    onAsk={onAsk}
                    context={{
                      kind: "aksje",
                      title: row.name,
                      detail: `${row.symbol}: ${qty(row.quantity)} stk, siste ${money(row.last)}, GAV ${money(row.gav)}, avkastning ${pct(row.pnlPct)}.`,
                      symbol: row.symbol,
                    }}
                  />
                </td>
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
  returns,
  onOpen,
  onAsk,
  onRemove,
}: {
  items: { symbol: string; name: string }[];
  quotes: Record<string, Quote>;
  returns: Record<string, number>;
  onOpen: (symbol: string) => void;
  onAsk: (context: AskContext) => void;
  onRemove?: (symbol: string) => void;
}) {
  if (items.length === 0) return <div className="empty">Listen er tom. Søk opp en aksje og følg den.</div>;
  return (
    <table>
      <thead>
        <tr>
          <th>Navn</th>
          <th>Siste</th>
          <th>I dag</th>
          <th>Periode</th>
          <th></th>
          {onRemove ? <th></th> : null}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const q = quotes[item.symbol];
          return (
            <tr key={item.symbol} onClick={() => onOpen(item.symbol)}>
              <td>
                <div className="stock-id">
                  <Logo symbol={item.symbol} name={item.name} />
                  <div className="namecell">
                    <strong>{item.name}</strong>
                    <small>{item.symbol}</small>
                  </div>
                </div>
              </td>
              <td>{q ? money(q.last) : "–"}</td>
              <td className={tone(q?.changePercent ?? 0)}>{q ? pct(q.changePercent) : "–"}</td>
              <td className={tone(returns[item.symbol] ?? 0)}>{returns[item.symbol] != null ? pct(returns[item.symbol]) : "–"}</td>
              <td onClick={(event) => event.stopPropagation()}>
                <AskButton
                  onAsk={onAsk}
                  context={{
                    kind: "aksje",
                    title: item.name,
                    detail: `${item.symbol}. Siste kurs ${q ? money(q.last) : "ukjent"}.`,
                    symbol: item.symbol,
                  }}
                />
              </td>
              {onRemove ? (
                <td onClick={(e) => e.stopPropagation()}>
                  <button className="text-btn" onClick={() => onRemove(item.symbol)}>
                    Fjern
                  </button>
                </td>
              ) : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function recommendationLabel(value: string | null) {
  if (!value) return "–";
  const map: Record<string, string> = {
    strong_buy: "Sterk kjøp",
    buy: "Kjøp",
    hold: "Hold",
    sell: "Selg",
    strong_sell: "Sterk selg",
    underperform: "Svak",
    none: "Ingen",
  };
  return map[value] ?? value;
}

function trendLabel(period: string) {
  if (period === "0m") return "Nå";
  if (period === "-1m") return "1 mnd";
  if (period === "-2m") return "2 mnd";
  if (period === "-3m") return "3 mnd";
  return period;
}

function Instrument({
  quote,
  chart,
  brush,
  profile,
  tab,
  setTab,
  period,
  custom,
  range,
  onPeriod,
  onRange,
  news,
  holding,
  hide,
  watched,
  lists,
  periodPct,
  onAsk,
  newsSort,
  sortBusy,
  onSortNews,
  onBack,
  onWatch,
  onUnwatch,
}: {
  quote: Quote;
  chart: Point[];
  brush: Point[];
  profile: Profile | null;
  tab: StockTab;
  setTab: (tab: StockTab) => void;
  period: Period;
  custom: boolean;
  range: { from: number; to: number } | null;
  onPeriod: (period: Period) => void;
  onRange: (from: number, to: number) => void;
  news: NewsItem[];
  holding?: Holding & { marketValue: number; pnl: number; pnlPct: number };
  hide: boolean;
  watched: boolean;
  lists: Watchlist[];
  periodPct: number | null;
  onAsk: (context: AskContext) => void;
  newsSort: "time" | "relevance";
  sortBusy: boolean;
  onSortNews: () => void;
  onBack: () => void;
  onWatch: (listId: string) => Promise<void>;
  onUnwatch: () => Promise<void>;
}) {
  const [pick, setPick] = useState(false);
  const ownedSince = holding?.bought_on ? Date.parse(`${holding.bought_on}T00:00:00+01:00`) : 0;
  const brushFrom = range?.from ?? Math.max(brush[0]?.t ?? 0, periodStart(period, ownedSince) || (brush[0]?.t ?? 0));
  const brushTo = range?.to ?? brush[brush.length - 1]?.t ?? Date.now();
  const keys = profile?.keys;
  const analyst = profile?.analyst;
  const book = profile?.book;

  return (
    <section>
      <button className="text-btn" onClick={onBack}>
        Tilbake
      </button>
      <div className="instrument-top">
        <div className="stock-id">
          <Logo symbol={quote.symbol} name={quote.name} />
          <div>
            <p className="kicker">
              {quote.symbol} · {quote.exchange}
            </p>
            <h1>{quote.name}</h1>
            <p className="price-lg">
              {money(quote.last)} <span className="muted">{quote.currency}</span>
            </p>
            <p className={`delta ${tone(quote.changePercent)}`}>
              {signedMoney(quote.change)} ({pct(quote.changePercent)})
              {periodPct != null ? <span className="muted"> · perioden {pct(periodPct)}</span> : null}
            </p>
          </div>
        </div>
        <div className="row-actions start">
          <AskButton
            onAsk={onAsk}
            context={{
              kind: "aksje",
              title: quote.name,
              detail: `${quote.symbol}. Siste kurs ${money(quote.last)}, i dag ${pct(quote.changePercent)}.${holding ? ` Du eier ${qty(holding.quantity)} stk med GAV ${money(holding.gav)}.` : ""}`,
              symbol: quote.symbol,
            }}
          />
          <button className="text-btn" onClick={() => (watched ? onUnwatch() : setPick((v) => !v))}>
            {watched ? "Følger" : "Følg"}
          </button>
        </div>
      </div>
      {pick ? (
        <div className="panel">
          <div className="panel-b row-actions start">
            {lists.map((list) => (
              <button
                key={list.id}
                className="text-btn"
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

      <nav className="sections inner" aria-label="Aksjeseksjoner">
        {STOCK_TABS.map((item) => (
          <button key={item.id} aria-current={tab === item.id ? "page" : undefined} onClick={() => setTab(item.id)}>
            <SectionIcon name={item.id} />
            {item.label}
          </button>
        ))}
      </nav>

      {tab === "oversikt" || tab === "graf" ? (
        <section className="panel">
          <div className="panel-h">
            <h2>Kurs</h2>
            <div className="row-actions start">
              <AskButton
                onAsk={onAsk}
                context={{
                  kind: "graf",
                  title: `Kursgraf for ${quote.name}`,
                  detail: `${quote.symbol}. Siste kurs ${money(quote.last)}, periodeavkastning ${periodPct != null ? pct(periodPct) : "ukjent"}.`,
                  symbol: quote.symbol,
                }}
              />
              <PeriodBar period={period} custom={custom} onPeriod={onPeriod} />
            </div>
          </div>
          <div className="panel-b">
            <Chart points={chart} height={tab === "graf" ? 360 : 280} />
            <RangeBrush points={brush} from={brushFrom} to={brushTo} onChange={onRange} />
          </div>
          {tab === "oversikt" ? (
            <div className="keys">
              <div className="key"><span>I dag høy</span><strong>{quote.dayHigh != null ? money(quote.dayHigh) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: i dag høy`, detail: `Dagens høyeste kurs er ${quote.dayHigh ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              <div className="key"><span>I dag lav</span><strong>{quote.dayLow != null ? money(quote.dayLow) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: i dag lav`, detail: `Dagens laveste kurs er ${quote.dayLow ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              <div className="key"><span>52 uker høy</span><strong>{quote.week52High != null ? money(quote.week52High) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: 52 uker høy`, detail: `Høyeste kurs siste 52 uker er ${quote.week52High ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              <div className="key"><span>52 uker lav</span><strong>{quote.week52Low != null ? money(quote.week52Low) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: 52 uker lav`, detail: `Laveste kurs siste 52 uker er ${quote.week52Low ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              <div className="key"><span>Beste kjøp</span><strong>{book?.levels[0]?.bid != null ? money(book.levels[0].bid) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: beste kjøp`, detail: `Beste kjøpskurs er ${book?.levels[0]?.bid ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              <div className="key"><span>Beste salg</span><strong>{book?.levels[0]?.ask != null ? money(book.levels[0].ask) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: beste salg`, detail: `Beste salgskurs er ${book?.levels[0]?.ask ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
              {holding ? (
                <>
                  <div className="key"><span>Du eier</span><strong>{qty(holding.quantity)} · GAV {money(holding.gav)}</strong></div>
                  <div className="key"><span>Kjøpt</span><strong>{boughtLabel(holding.bought_on) ?? "–"}</strong></div>
                  <div className="key"><span>Eid</span><strong>{heldFor(holding.bought_on) ?? "–"}</strong></div>
                  <div className="key"><span>Avkastning</span><strong className={tone(holding.pnl)}>{signedMoney(holding.pnl, hide)} ({pct(holding.pnlPct)})</strong></div>
                </>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "oversikt" ? (
        <div className="split">
          <section className="panel">
            <div className="panel-h">
              <h2>Nyheter</h2>
              <AskButton onAsk={onAsk} context={{ kind: "nyheter", title: `Nyheter om ${quote.name}`, detail: news.slice(0, 5).map((item) => item.title).join(" | "), symbol: quote.symbol }} />
            </div>
            <NewsList items={news.slice(0, 5)} onOpen={() => setTab("nyheter")} onAsk={onAsk} />
          </section>
          <section className="panel">
            <div className="panel-h">
              <h2>Analytikere</h2>
              <AskButton
                onAsk={onAsk}
                context={{
                  kind: "analytikere",
                  title: `Analytikere om ${quote.name}`,
                  detail: `Anbefaling ${recommendationLabel(analyst?.recommendation ?? null)}. Snittkursmål ${analyst?.targetMean ?? "ukjent"}. ${analyst?.analysts ?? 0} analytikere.`,
                  symbol: quote.symbol,
                }}
              />
            </div>
            <div className="panel-b">
              <p>Anbefaling: <strong>{recommendationLabel(analyst?.recommendation ?? null)}</strong></p>
              <p>Snittkursmål: <strong>{analyst?.targetMean != null ? money(analyst.targetMean) : "–"}</strong></p>
              <p className="muted">{analyst?.analysts != null ? `${analyst.analysts} analytikere` : "Ingen analytikerdata"}</p>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "dybde" ? (
        <section className="panel">
          <div className="panel-h">
            <h2>Ordredybde</h2>
            <div className="row-actions start">
              <AskButton
                onAsk={onAsk}
                context={{
                  kind: "ordredybde",
                  title: `Ordredybde for ${quote.name}`,
                  detail: `Beste kjøp ${book?.levels[0]?.bid ?? "ukjent"}, beste salg ${book?.levels[0]?.ask ?? "ukjent"}.`,
                  symbol: quote.symbol,
                }}
              />
              <span className="muted">{book?.source ?? "Oslo Børs"}</span>
            </div>
          </div>
          {book && book.levels.length > 0 ? (
            <table className="book">
              <thead>
                <tr>
                  <th>Ordre</th>
                  <th>Antall</th>
                  <th>Kjøp</th>
                  <th>Salg</th>
                  <th>Antall</th>
                  <th>Ordre</th>
                </tr>
              </thead>
              <tbody>
                {book.levels.map((level, index) => (
                  <tr key={index}>
                    <td>{level.bidOrders ?? "–"}</td>
                    <td>{level.bidShares != null ? qty(level.bidShares) : "–"}</td>
                    <td className="up">{level.bid != null ? money(level.bid) : "–"}</td>
                    <td className="down">{level.ask != null ? money(level.ask) : "–"}</td>
                    <td>{level.askShares != null ? qty(level.askShares) : "–"}</td>
                    <td>{level.askOrders ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">Ordredybde er ikke tilgjengelig for denne aksjen akkurat nå.</div>
          )}
        </section>
      ) : null}

      {tab === "nyheter" ? (
        <section className="panel">
          <div className="panel-h">
            <h2>Nyheter</h2>
            <div className="row-actions start">
              <button className="text-btn" aria-pressed={newsSort === "relevance"} disabled={sortBusy} onClick={onSortNews}>
                {sortBusy ? "Sorterer…" : newsSort === "relevance" ? "Nyeste først" : "Sorter etter relevans"}
              </button>
              <PeriodBar period={period} custom={custom} onPeriod={onPeriod} />
            </div>
          </div>
          {newsSort === "relevance" ? <p className="panel-b sort-note">Sortert etter relevans for kursen og fremtiden.</p> : null}
          <NewsList items={news} onOpen={() => undefined} onAsk={onAsk} />
        </section>
      ) : null}

      {tab === "analytikere" ? (
        <section className="panel">
          <div className="panel-h">
            <h2>Analytikere</h2>
            <AskButton onAsk={onAsk} context={{ kind: "analytikere", title: `Analytikere om ${quote.name}`, detail: `Anbefaling ${recommendationLabel(analyst?.recommendation ?? null)}. Snittkursmål ${analyst?.targetMean ?? "ukjent"}.`, symbol: quote.symbol }} />
          </div>
          <div className="keys">
            <div className="key"><span>Anbefaling</span><strong>{recommendationLabel(analyst?.recommendation ?? null)}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: anbefaling`, detail: `Anbefalingen er ${recommendationLabel(analyst?.recommendation ?? null)}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Antall</span><strong>{analyst?.analysts ?? "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: antall analytikere`, detail: `${analyst?.analysts ?? "Ukjent"} analytikere følger aksjen.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Lavt kursmål</span><strong>{analyst?.targetLow != null ? money(analyst.targetLow) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: lavt kursmål`, detail: `Laveste kursmål er ${analyst?.targetLow ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Snitt kursmål</span><strong>{analyst?.targetMean != null ? money(analyst.targetMean) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: snitt kursmål`, detail: `Snittkursmålet er ${analyst?.targetMean ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Høyt kursmål</span><strong>{analyst?.targetHigh != null ? money(analyst.targetHigh) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: høyt kursmål`, detail: `Høyeste kursmål er ${analyst?.targetHigh ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Siste kurs</span><strong>{money(quote.last)}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: siste kurs`, detail: `Siste kurs er ${money(quote.last)}.`, symbol: quote.symbol }} /></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Periode</th>
                <th>Sterk kjøp</th>
                <th>Kjøp</th>
                <th>Hold</th>
                <th>Selg</th>
                <th>Sterk selg</th>
              </tr>
            </thead>
            <tbody>
              {(analyst?.trend ?? []).map((row) => (
                <tr key={row.period}>
                  <td>{trendLabel(row.period)}</td>
                  <td>{row.strongBuy}</td>
                  <td>{row.buy}</td>
                  <td>{row.hold}</td>
                  <td>{row.sell}</td>
                  <td>{row.strongSell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === "nokkel" ? (
        <section className="panel">
          <div className="panel-h">
            <h2>Nøkkeltall</h2>
            <AskButton onAsk={onAsk} context={{ kind: "nøkkeltall", title: `Nøkkeltall for ${quote.name}`, detail: `P/E ${keys?.pe ?? "ukjent"}, direkteavkastning ${keys?.dividendYield ?? "ukjent"}, sektor ${keys?.sector ?? "ukjent"}.`, symbol: quote.symbol }} />
          </div>
          <div className="keys">
            <div className="key"><span>Markedsverdi</span><strong>{keys?.marketCap != null ? qty(keys.marketCap) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: markedsverdi`, detail: `Markedsverdien er ${keys?.marketCap ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>P/E</span><strong>{keys?.pe != null ? money(keys.pe) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: P/E`, detail: `P/E er ${keys?.pe ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>P/B</span><strong>{keys?.pb != null ? money(keys.pb) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: P/B`, detail: `P/B er ${keys?.pb ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>EPS</span><strong>{keys?.eps != null ? money(keys.eps) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: EPS`, detail: `EPS er ${keys?.eps ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Direkteavkastning</span><strong>{keys?.dividendYield != null ? pct(keys.dividendYield * 100).replace("+", "") : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: direkteavkastning`, detail: `Direkteavkastningen er ${keys?.dividendYield ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Utbytte per aksje</span><strong>{keys?.dividendRate != null ? money(keys.dividendRate) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: utbytte per aksje`, detail: `Utbytte per aksje er ${keys?.dividendRate ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Beta</span><strong>{keys?.beta != null ? money(keys.beta) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: beta`, detail: `Beta er ${keys?.beta ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Åpning</span><strong>{keys?.open != null ? money(keys.open) : "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: åpning`, detail: `Åpningskursen er ${keys?.open ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Neste rapport</span><strong>{keys?.earningsDate ?? "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: neste rapport`, detail: `Neste rapport er ${keys?.earningsDate ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Eks. utbytte</span><strong>{keys?.exDividendDate ?? "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: eks. utbytte`, detail: `Eks. utbytte er ${keys?.exDividendDate ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Sektor</span><strong>{keys?.sector ?? "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: sektor`, detail: `Sektoren er ${keys?.sector ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
            <div className="key"><span>Bransje</span><strong>{keys?.industry ?? "–"}</strong><AskButton onAsk={onAsk} context={{ kind: "tall", title: `${quote.name}: bransje`, detail: `Bransjen er ${keys?.industry ?? "ukjent"}.`, symbol: quote.symbol }} /></div>
          </div>
          {keys?.description ? (
            <p className="panel-b about">
              {keys.description}{" "}
              <AskButton onAsk={onAsk} context={{ kind: "aksje", title: `Om ${quote.name}`, detail: keys.description.slice(0, 700), symbol: quote.symbol }} />
            </p>
          ) : null}
          <div className="panel-b muted">
            {[keys?.city, keys?.country].filter(Boolean).join(", ")}
            {keys?.employees != null ? ` · ${qty(keys.employees)} ansatte` : ""}
            {keys?.website ? (
              <>
                {" · "}
                <a href={keys.website} target="_blank" rel="noreferrer">{keys.website}</a>
              </>
            ) : null}
          </div>
        </section>
      ) : null}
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
  dialog: { type: string; symbol?: string; name?: string };
  lists: Watchlist[];
  cash: number;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [symbol, setSymbol] = useState(dialog.symbol ?? "");
  const [name, setName] = useState(dialog.name ?? "");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [gav, setGav] = useState("");
  const [amount, setAmount] = useState("5000");
  const [listName, setListName] = useState(dialog.type === "rename" ? dialog.name ?? "" : "");
  const [listId, setListId] = useState(dialog.name && dialog.type === "watch" ? dialog.name : lists[0]?.id ?? "");
  const [hits, setHits] = useState<{ symbol: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!symbol || dialog.symbol || (dialog.type !== "holding" && dialog.type !== "watch" && dialog.type !== "dividend")) return;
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
      if (dialog.type === "holding") {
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
        await api("/api/cash", { method: "POST", body: JSON.stringify({ kind: "deposit", amount: Number(amount.replace(",", ".")) }) });
      } else if (dialog.type === "dividend") {
        await api("/api/dividend", {
          method: "POST",
          body: JSON.stringify({ symbol, name, amount: Number(amount.replace(",", ".")) }),
        });
      } else if (dialog.type === "list") {
        await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "create", name: listName }) });
      } else if (dialog.type === "rename") {
        await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "rename", listId: dialog.symbol, name: listName }) });
      } else if (dialog.type === "watch") {
        await api("/api/watch", { method: "POST", body: JSON.stringify({ action: "add", listId, symbol, name }) });
      }
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noe gikk galt.");
    } finally {
      setBusy(false);
    }
  }

  const title =
    dialog.type === "holding"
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
        {dialog.type === "holding" || dialog.type === "watch" || dialog.type === "dividend" ? (
          <>
            <div className="field">
              <label>Aksje</label>
              <input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} placeholder="DNB.OL" disabled={Boolean(dialog.symbol)} />
            </div>
            {hits.length > 0 && !dialog.symbol ? (
              <div className="hits inline">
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
        {dialog.type === "holding" ? (
          <>
            <div className="field">
              <label>Antall</label>
              <input value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="field">
              <label>GAV</label>
              <input value={gav} onChange={(e) => setGav(e.target.value)} />
            </div>
          </>
        ) : null}
        {dialog.type === "cash" || dialog.type === "dividend" ? (
          <div className="field">
            <label>{dialog.type === "dividend" ? "Utbytte i kroner" : `Beløp (tilgjengelig ${money(cash)})`}</label>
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
          <button className="text-btn" onClick={onClose}>
            Avbryt
          </button>
          <button className="solid-btn" disabled={busy} onClick={submit}>
            Lagre
          </button>
        </div>
      </div>
    </div>
  );
}
