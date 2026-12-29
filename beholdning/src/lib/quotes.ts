const YAHOO = "https://query1.finance.yahoo.com";
const UA = "Mozilla/5.0 (compatible; Beholdning/1.0)";

export type Quote = {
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
  marketTime: number | null;
};

export type ChartPoint = { t: number; v: number };

export type SearchHit = {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
};

type CacheEntry<T> = { at: number; value: T };

const quoteCache = new Map<string, CacheEntry<Quote>>();
const chartCache = new Map<string, CacheEntry<ChartPoint[]>>();
const searchCache = new Map<string, CacheEntry<SearchHit[]>>();

const QUOTE_TTL = 25_000;
const CHART_TTL = 60_000;
const SEARCH_TTL = 120_000;

export function normalizeSymbol(raw: string): string | null {
  const symbol = raw.trim().toUpperCase();
  if (!/^[A-Z0-9.^%=-]{1,20}$/.test(symbol)) return null;
  return symbol;
}

async function yahoo(path: string): Promise<unknown> {
  const response = await fetch(`${YAHOO}${path}`, {
    headers: { "user-agent": UA, accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Kurskilde svarte ${response.status}`);
  }
  return response.json();
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function getQuote(symbol: string): Promise<Quote> {
  const cached = quoteCache.get(symbol);
  if (cached && Date.now() - cached.at < QUOTE_TTL) return cached.value;

  const data = (await yahoo(`/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`)) as {
    chart?: { result?: Array<{ meta?: Record<string, unknown> }> };
  };
  const meta = data.chart?.result?.[0]?.meta;
  if (!meta) throw new Error(`Fant ikke kurs for ${symbol}`);

  const last = num(meta.regularMarketPrice) ?? 0;
  const changeFromMeta = num(meta.fulldayChange);
  const pctFromMeta = num(meta.regularMarketChangePercent);
  const previousClose =
    changeFromMeta != null ? last - changeFromMeta : (num(meta.chartPreviousClose) ?? num(meta.previousClose) ?? last);
  const change = changeFromMeta ?? last - previousClose;
  const changePercent = pctFromMeta ?? (previousClose ? (change / previousClose) * 100 : 0);
  const quote: Quote = {
    symbol: String(meta.symbol ?? symbol),
    name: symbol === "OSEBX.OL" ? "Hovedindeksen" : String(meta.longName ?? meta.shortName ?? symbol),
    currency: String(meta.currency ?? "NOK"),
    exchange: String(meta.fullExchangeName ?? meta.exchangeName ?? ""),
    last,
    previousClose,
    change,
    changePercent,
    dayHigh: num(meta.regularMarketDayHigh),
    dayLow: num(meta.regularMarketDayLow),
    week52High: num(meta.fiftyTwoWeekHigh),
    week52Low: num(meta.fiftyTwoWeekLow),
    volume: num(meta.regularMarketVolume),
    marketTime: num(meta.regularMarketTime),
  };
  quoteCache.set(symbol, { at: Date.now(), value: quote });
  return quote;
}

export async function getQuotes(symbols: string[]): Promise<Record<string, Quote>> {
  const unique = [...new Set(symbols)];
  const entries = await Promise.all(
    unique.map(async (symbol) => {
      try {
        return [symbol, await getQuote(symbol)] as const;
      } catch {
        return [symbol, null] as const;
      }
    }),
  );
  const out: Record<string, Quote> = {};
  for (const [symbol, quote] of entries) {
    if (quote) out[symbol] = quote;
  }
  return out;
}

const RANGE_MAP: Record<string, { range: string; interval: string }> = {
  "1d": { range: "1d", interval: "5m" },
  "1w": { range: "5d", interval: "15m" },
  "1m": { range: "1mo", interval: "1d" },
  "3m": { range: "3mo", interval: "1d" },
  ytd: { range: "ytd", interval: "1d" },
  "1y": { range: "1y", interval: "1d" },
  "5y": { range: "5y", interval: "1wk" },
};

export async function getChart(symbol: string, period: string): Promise<ChartPoint[]> {
  const spec = RANGE_MAP[period] ?? RANGE_MAP["1m"];
  const key = `${symbol}:${spec.range}:${spec.interval}`;
  const cached = chartCache.get(key);
  if (cached && Date.now() - cached.at < CHART_TTL) return cached.value;

  const data = (await yahoo(
    `/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${spec.interval}&range=${spec.range}`,
  )) as {
    chart?: {
      result?: Array<{
        timestamp?: number[];
        indicators?: { quote?: Array<{ close?: Array<number | null> }> };
      }>;
    };
  };
  const result = data.chart?.result?.[0];
  const stamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];
  const points: ChartPoint[] = [];
  for (let i = 0; i < stamps.length; i++) {
    const close = closes[i];
    if (typeof close === "number" && Number.isFinite(close)) {
      points.push({ t: stamps[i] * 1000, v: close });
    }
  }
  chartCache.set(key, { at: Date.now(), value: points });
  return points;
}

export async function searchSymbols(query: string): Promise<SearchHit[]> {
  const q = query.trim().slice(0, 40);
  if (q.length < 1) return [];
  const cached = searchCache.get(q.toLowerCase());
  if (cached && Date.now() - cached.at < SEARCH_TTL) return cached.value;

  const data = (await yahoo(
    `/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=12&newsCount=0`,
  )) as {
    quotes?: Array<{
      symbol?: string;
      shortname?: string;
      longname?: string;
      exchDisp?: string;
      quoteType?: string;
      exchange?: string;
    }>;
  };
  const hits: SearchHit[] = [];
  for (const row of data.quotes ?? []) {
    const symbol = row.symbol ? normalizeSymbol(row.symbol) : null;
    if (!symbol) continue;
    if (row.quoteType && !["EQUITY", "ETF", "INDEX", "MUTUALFUND"].includes(row.quoteType)) continue;
    hits.push({
      symbol,
      name: row.longname || row.shortname || symbol,
      exchange: row.exchDisp || row.exchange || "",
      type: row.quoteType || "EQUITY",
    });
  }
  if (/^[A-Z]{2,6}$/.test(q.toUpperCase())) {
    const oslo = `${q.toUpperCase()}.OL`;
    if (!hits.some((hit) => hit.symbol === oslo)) {
      try {
        const quote = await getQuote(oslo);
        hits.unshift({
          symbol: quote.symbol,
          name: quote.name,
          exchange: quote.exchange || "Oslo",
          type: "EQUITY",
        });
      } catch {
        // No Oslo listing for this ticker.
      }
    }
  }
  hits.sort((a, b) => Number(b.exchange === "Oslo") - Number(a.exchange === "Oslo"));
  const unique: SearchHit[] = [];
  for (const hit of hits) {
    if (!unique.some((row) => row.symbol === hit.symbol)) unique.push(hit);
  }
  searchCache.set(q.toLowerCase(), { at: Date.now(), value: unique });
  return unique;
}

export const MARKET_SYMBOLS = [
  "OSEBX.OL",
  "EQNR.OL",
  "DNB.OL",
  "KOG.OL",
  "NHY.OL",
  "MOWI.OL",
  "TEL.OL",
  "AKER.OL",
  "YAR.OL",
  "ORK.OL",
  "SALM.OL",
  "AKRBP.OL",
  "SUBC.OL",
  "GJF.OL",
  "STB.OL",
  "TOM.OL",
];
