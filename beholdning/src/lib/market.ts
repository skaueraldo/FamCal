import { getQuote, normalizeSymbol, periodStart, type Quote } from "./quotes";

const UA = "Mozilla/5.0 (compatible; Beholdning/1.0)";

export type NewsItem = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  published: number;
  symbol: string;
  name: string;
};

export type OrderLevel = {
  bidOrders: number | null;
  bidShares: number | null;
  bid: number | null;
  ask: number | null;
  askShares: number | null;
  askOrders: number | null;
};

export type AnalystView = {
  recommendation: string | null;
  analysts: number | null;
  targetMean: number | null;
  targetHigh: number | null;
  targetLow: number | null;
  trend: { period: string; strongBuy: number; buy: number; hold: number; sell: number; strongSell: number }[];
};

export type KeyFigures = {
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
};

type CacheEntry<T> = { at: number; value: T };
const newsCache = new Map<string, CacheEntry<NewsItem[]>>();
const profileCache = new Map<string, CacheEntry<{ analyst: AnalystView; keys: KeyFigures }>>();
const bookCache = new Map<string, CacheEntry<{ levels: OrderLevel[]; updated: string | null }>>();
const isinCache = new Map<string, CacheEntry<string | null>>();

let crumbCache: { at: number; crumb: string; cookie: string } | null = null;

function raw(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value && typeof value === "object" && "raw" in value) {
    const n = (value as { raw?: unknown }).raw;
    return typeof n === "number" && Number.isFinite(n) ? n : null;
  }
  return null;
}

function text(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object" && "fmt" in value) {
    const fmt = (value as { fmt?: unknown }).fmt;
    return typeof fmt === "string" ? fmt : null;
  }
  return null;
}

async function yahooCrumb(): Promise<{ crumb: string; cookie: string }> {
  if (crumbCache && Date.now() - crumbCache.at < 30 * 60_000) return crumbCache;
  const boot = await fetch("https://fc.yahoo.com", { headers: { "user-agent": UA }, cache: "no-store" });
  const cookies = typeof boot.headers.getSetCookie === "function" ? boot.headers.getSetCookie() : [];
  const cookie = cookies.map((row) => row.split(";")[0]).join("; ");
  const crumbRes = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", {
    headers: { "user-agent": UA, cookie },
    cache: "no-store",
  });
  const crumb = (await crumbRes.text()).trim();
  if (!crumbRes.ok || !crumb || crumb.includes("<")) throw new Error("Kunne ikke hente nøkkeltall.");
  crumbCache = { at: Date.now(), crumb, cookie };
  return crumbCache;
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function googleNews(symbol: string, name: string): Promise<NewsItem[]> {
  const query = `"${name.replace(/"/g, "")}"`;
  const response = await fetch(
    `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=no&gl=NO&ceid=NO:no`,
    { headers: { "user-agent": UA, accept: "application/rss+xml" }, cache: "no-store" },
  );
  if (!response.ok) return [];
  const xml = await response.text();
  const items: NewsItem[] = [];
  for (const block of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = decodeXml(block[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim();
    const url = decodeXml(block[1].match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "").trim();
    const published = Date.parse(block[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "");
    const publisher = decodeXml(block[1].match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "Nyhet").trim();
    if (!title || !url) continue;
    items.push({
      id: url,
      title,
      publisher,
      url,
      published: Number.isFinite(published) ? published : 0,
      symbol,
      name,
    });
    if (items.length >= 12) break;
  }
  return items;
}

const worldCache: { at: number; value: NewsItem[] } = { at: 0, value: [] };

async function rssItems(url: string, limit: number): Promise<NewsItem[]> {
  const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/rss+xml" }, cache: "no-store" });
  if (!response.ok) return [];
  const xml = await response.text();
  const items: NewsItem[] = [];
  for (const block of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = decodeXml(block[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim();
    const link = decodeXml(block[1].match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "").trim();
    const published = Date.parse(block[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "");
    const publisher = decodeXml(block[1].match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "Nyhet").trim();
    if (!title || !link) continue;
    items.push({
      id: link,
      title,
      publisher,
      url: link,
      published: Number.isFinite(published) ? published : 0,
      symbol: "WORLD",
      name: "Verden",
    });
    if (items.length >= limit) break;
  }
  return items;
}

export async function getWorldNews(): Promise<NewsItem[]> {
  if (worldCache.value.length && Date.now() - worldCache.at < 180_000) return worldCache.value;
  const searches = [
    "SpaceX OR Starship when:7d",
    "Claude OR Anthropic OR OpenAI OR \"ny modell\" when:7d",
    "Nvidia OR oppkjøp OR acquisition OR acquires when:7d",
    "Cuba OR krig OR war OR sanksjoner OR sanctions when:3d",
    "strømpris OR elektrisitet OR oljepris OR rente OR \"interest rate\" when:3d",
  ];
  const urls = [
    "https://news.google.com/rss?hl=no&gl=NO&ceid=NO:no",
    "https://news.google.com/rss/headlines/section/geo/WORLD?hl=en-US&gl=US&ceid=US:en",
    ...searches.map(
      (query) =>
        `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=no&gl=NO&ceid=NO:no`,
    ),
    ...searches.map(
      (query) =>
        `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`,
    ),
  ];
  const batches = await Promise.all(urls.map((url) => rssItems(url, 12).catch(() => [])));
  const seen = new Set<string>();
  const items = batches
    .flat()
    .filter((item) => {
      const key = item.title.toLowerCase();
      if (seen.has(key) || seen.has(item.id)) return false;
      seen.add(key);
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => b.published - a.published)
    .slice(0, 60);
  worldCache.at = Date.now();
  worldCache.value = items;
  return items;
}

export async function searchNews(query: string): Promise<NewsItem[]> {
  const clean = query.replace(/["\n]/g, " ").trim().slice(0, 140);
  if (!clean) return [];
  return rssItems(
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${clean} when:14d`)}&hl=no&gl=NO&ceid=NO:no`,
    8,
  );
}

export async function getNews(symbol: string, name = symbol): Promise<NewsItem[]> {
  const cached = newsCache.get(symbol);
  if (cached && Date.now() - cached.at < 120_000) return cached.value;
  const items = await googleNews(symbol, name === symbol ? symbol.replace(/\.OL$/i, "") : name);
  newsCache.set(symbol, { at: Date.now(), value: items });
  return items;
}

export function filterNews(items: NewsItem[], period: string, from?: number, to?: number): NewsItem[] {
  const start = from ?? periodStart(period) ?? 0;
  const end = to ?? Date.now() + 60_000;
  return items.filter((item) => item.published >= start && item.published <= end);
}

export async function getProfile(symbol: string): Promise<{ analyst: AnalystView; keys: KeyFigures }> {
  const cached = profileCache.get(symbol);
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.value;
  const { crumb, cookie } = await yahooCrumb();
  const modules = "financialData,recommendationTrend,summaryDetail,defaultKeyStatistics,calendarEvents,assetProfile,summaryProfile";
  const response = await fetch(
    `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?modules=${modules}&crumb=${encodeURIComponent(crumb)}`,
    { headers: { "user-agent": UA, cookie, accept: "application/json" }, cache: "no-store" },
  );
  if (!response.ok) throw new Error("Nøkkeltall kunne ikke hentes.");
  const data = (await response.json()) as { quoteSummary?: { result?: Array<Record<string, Record<string, unknown>>> } };
  const result = data.quoteSummary?.result?.[0] ?? {};
  const financial = result.financialData ?? {};
  const detail = result.summaryDetail ?? {};
  const stats = result.defaultKeyStatistics ?? {};
  const calendar = result.calendarEvents ?? {};
  const profile = result.assetProfile ?? result.summaryProfile ?? {};
  const earnings = (calendar.earnings ?? {}) as { earningsDate?: unknown[] };
  const trendRows = ((result.recommendationTrend?.trend as Array<Record<string, unknown>>) ?? []).map((row) => ({
    period: String(row.period ?? ""),
    strongBuy: Number(row.strongBuy ?? 0),
    buy: Number(row.buy ?? 0),
    hold: Number(row.hold ?? 0),
    sell: Number(row.sell ?? 0),
    strongSell: Number(row.strongSell ?? 0),
  }));
  const value = {
    analyst: {
      recommendation: text(financial.recommendationKey),
      analysts: raw(financial.numberOfAnalystOpinions),
      targetMean: raw(financial.targetMeanPrice),
      targetHigh: raw(financial.targetHighPrice),
      targetLow: raw(financial.targetLowPrice),
      trend: trendRows,
    },
    keys: {
      marketCap: raw(detail.marketCap),
      pe: raw(detail.trailingPE) ?? raw(stats.trailingPE),
      pb: raw(stats.priceToBook),
      eps: raw(stats.trailingEps),
      dividendYield: raw(detail.dividendYield),
      dividendRate: raw(detail.dividendRate),
      beta: raw(detail.beta) ?? raw(stats.beta),
      open: raw(detail.open),
      previousClose: raw(detail.previousClose),
      earningsDate: text(Array.isArray(earnings.earningsDate) ? earnings.earningsDate[0] : null),
      exDividendDate: text(calendar.exDividendDate),
      sector: text(profile.sector),
      industry: text(profile.industry),
      description: text(profile.longBusinessSummary),
      website: text(profile.website),
      employees: raw(profile.fullTimeEmployees),
      city: text(profile.city),
      country: text(profile.country),
    },
  };
  profileCache.set(symbol, { at: Date.now(), value });
  return value;
}

function parseNumber(value: string): number | null {
  const cleaned = value.replace(/\s/g, "").replace(/,/g, "");
  if (!cleaned || cleaned === "-") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

async function resolveIsin(symbol: string): Promise<string | null> {
  const cached = isinCache.get(symbol);
  if (cached && Date.now() - cached.at < 24 * 60 * 60_000) return cached.value;
  const ticker = symbol.replace(/\.OL$/i, "");
  const response = await fetch(`https://live.euronext.com/en/instrumentSearch/searchJSON?q=${encodeURIComponent(ticker)}`, {
    headers: { "user-agent": UA, accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    isinCache.set(symbol, { at: Date.now(), value: null });
    return null;
  }
  const rows = (await response.json()) as Array<{ isin?: string; mic?: string }>;
  const hit = rows.find((row) => row.mic === "XOSL" && row.isin) ?? rows.find((row) => row.isin);
  const isin = hit?.isin ?? null;
  isinCache.set(symbol, { at: Date.now(), value: isin });
  return isin;
}

export async function getOrderBook(symbol: string): Promise<{ levels: OrderLevel[]; updated: string | null; source: string }> {
  const cached = bookCache.get(symbol);
  if (cached && Date.now() - cached.at < 15_000) return { ...cached.value, source: "Oslo Børs" };
  const isin = symbol.endsWith(".OL") || !symbol.includes(".") ? await resolveIsin(symbol) : null;
  if (!isin) return { levels: [], updated: null, source: "Oslo Børs" };
  const response = await fetch(`https://live.euronext.com/en/ajax/getOrderBook/${isin}-XOSL`, {
    headers: {
      "user-agent": UA,
      accept: "text/html",
      "x-requested-with": "XMLHttpRequest",
      referer: `https://live.euronext.com/en/product/equities/${isin}-XOSL`,
    },
    cache: "no-store",
  });
  if (!response.ok) return { levels: [], updated: null, source: "Oslo Børs" };
  const html = await response.text();
  const levels: OrderLevel[] = [];
  for (const row of html.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const cells = [...row[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => cell[1].replace(/<[^>]+>/g, "").trim());
    if (cells.length < 6) continue;
    levels.push({
      bidOrders: parseNumber(cells[0]),
      bidShares: parseNumber(cells[1]),
      bid: parseNumber(cells[2]),
      ask: parseNumber(cells[3]),
      askShares: parseNumber(cells[4]),
      askOrders: parseNumber(cells[5]),
    });
  }
  const updated = html.match(/Updated[^<]{0,40}/)?.[0] ?? null;
  const value = { levels, updated };
  bookCache.set(symbol, { at: Date.now(), value });
  return { ...value, source: "Oslo Børs" };
}

export async function logoResponse(symbol: string): Promise<Response> {
  const safe = normalizeSymbol(symbol);
  if (!safe) return new Response("Ugyldig symbol", { status: 400 });
  const sources = [
    `https://financialmodelingprep.com/image-stock/${encodeURIComponent(safe)}.png`,
    `https://financialmodelingprep.com/image-stock/${encodeURIComponent(safe.replace(/\.OL$/i, ""))}.png`,
  ];
  for (const url of sources) {
    try {
      const response = await fetch(url, { headers: { "user-agent": UA }, cache: "force-cache" });
      if (!response.ok) continue;
      const type = response.headers.get("content-type") || "";
      if (!type.startsWith("image/")) continue;
      const body = await response.arrayBuffer();
      if (body.byteLength < 80) continue;
      return new Response(body, {
        headers: { "content-type": type, "cache-control": "public, max-age=86400" },
      });
    } catch {
      // Try the next logo source.
    }
  }
  return new Response(null, { status: 404 });
}

export async function namesFor(symbols: string[]): Promise<Record<string, Quote>> {
  const out: Record<string, Quote> = {};
  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        out[symbol] = await getQuote(symbol);
      } catch {
        // Skip symbols without a quote.
      }
    }),
  );
  return out;
}
