import { aiConfigured, complete } from "./ai";
import { getWorldNews, type NewsItem } from "./market";
import { recentMemory, remember, rememberedToday } from "./memory";
import {
  ensureAccount,
  getHoldings,
  recordDividend,
  setCash,
  setHolding,
  setReturn,
  trade,
} from "./portfolio";
import { getQuote, getQuotes, searchSymbols } from "./quotes";
import { scoreForHoldings } from "./relevance";

export type AskContext = {
  kind: string;
  title: string;
  detail: string;
  symbol?: string;
};

export type ChatTurn = { role: "you" | "app"; text: string };

const ALIASES: Record<string, { symbol: string; name: string }> = {
  dnb: { symbol: "DNB.OL", name: "DNB Bank" },
  "dnb bank": { symbol: "DNB.OL", name: "DNB Bank" },
  endur: { symbol: "ENDUR.OL", name: "Endúr" },
  endúr: { symbol: "ENDUR.OL", name: "Endúr" },
  kitron: { symbol: "KIT.OL", name: "Kitron" },
  kongsberg: { symbol: "KOG.OL", name: "Kongsberg Gruppen" },
  "kongsberg gruppen": { symbol: "KOG.OL", name: "Kongsberg Gruppen" },
  kog: { symbol: "KOG.OL", name: "Kongsberg Gruppen" },
  hydro: { symbol: "NHY.OL", name: "Norsk Hydro" },
  "norsk hydro": { symbol: "NHY.OL", name: "Norsk Hydro" },
  storebrand: { symbol: "STB.OL", name: "Storebrand" },
};

function num(raw: string): number {
  return Number(raw.replace(/\s/g, "").replace(",", "."));
}

async function resolveName(text: string): Promise<{ symbol: string; name: string } | null> {
  const lower = text.toLowerCase();
  const alias = Object.keys(ALIASES)
    .sort((a, b) => b.length - a.length)
    .find((key) => lower.includes(key));
  if (alias) return ALIASES[alias];
  const ticker = text.toUpperCase().match(/\b[A-Z]{2,6}(?:\.OL)?\b/);
  if (ticker) {
    const symbol = ticker[0].includes(".") ? ticker[0] : `${ticker[0]}.OL`;
    try {
      const quote = await getQuote(symbol);
      return { symbol: quote.symbol, name: quote.name };
    } catch {
      return null;
    }
  }
  const hits = await searchSymbols(text).catch(() => []);
  const oslo = hits.find((hit) => hit.exchange === "Oslo") ?? hits[0];
  return oslo ? { symbol: oslo.symbol, name: oslo.name } : null;
}

export async function handleAssistant(owner: string, message: string): Promise<string> {
  const text = message.trim();
  if (!text) return "Skriv hva som har endret seg, for eksempel «kjøpte 2 Kitron til 98» eller «utbytte Storebrand 120 kr».";

  const cashMatch = text.match(/(?:tilgjengelig|kontant(?:er)?|saldo)\D{0,12}(\d+(?:[.,]\d+)?)/i);
  if (cashMatch && !/utbytte/i.test(text)) {
    const cash = num(cashMatch[1]);
    await setCash(owner, cash);
    return `Tilgjengelig for handel er satt til ${cash.toLocaleString("nb-NO")} kr.`;
  }

  const divMatch = text.match(/utbytte.*?(\d+(?:[.,]\d+)?)\s*(?:kr|nok)?/i) ?? text.match(/(\d+(?:[.,]\d+)?)\s*(?:kr|nok)?\s*(?:i\s+)?utbytte/i);
  if (/utbytte/i.test(text) && divMatch) {
    const stock = await resolveName(text);
    if (!stock) return "Jeg fant ikke hvilken aksje utbyttet gjelder.";
    const amount = num(divMatch[1]);
    await recordDividend(owner, { ...stock, amount });
    return `Registrerte ${amount.toLocaleString("nb-NO")} kr i utbytte fra ${stock.name}. Beløpet er lagt til tilgjengelig for handel.`;
  }

  const returnMatch = text.match(/([+-]?\d+(?:[.,]\d+)?)\s*%/);
  if (returnMatch && /(avkast|gått|opp|ned|prosent)/i.test(text)) {
    const stock = await resolveName(text);
    if (!stock) return "Jeg fant ikke hvilken aksje avkastningen gjelder.";
    const quote = await getQuote(stock.symbol);
    const pct = num(returnMatch[1]);
    await setReturn(owner, stock.symbol, pct, quote.last);
    return `${stock.name} er satt til ${pct.toLocaleString("nb-NO")} % avkastning ut fra siste kurs ${quote.last.toLocaleString("nb-NO")}.`;
  }

  const tradeMatch = text.match(/(kjøpte|kjopt|kjøp|solgte|solgt|selg)\s+(\d+(?:[.,]\d+)?)\s*(?:stk|aksjer)?/i);
  if (tradeMatch) {
    const stock = await resolveName(text);
    if (!stock) return "Jeg fant ikke aksjen i meldingen.";
    const quantity = num(tradeMatch[2]);
    const priceMatch = text.match(/(?:til|kurs|à|a)\s*(\d+(?:[.,]\d+)?)/i);
    const side = /solg/i.test(tradeMatch[1]) ? "sell" : "buy";
    await trade(owner, {
      side,
      symbol: stock.symbol,
      name: stock.name,
      quantity,
      price: priceMatch ? num(priceMatch[1]) : undefined,
    });
    return `${side === "buy" ? "Kjøpte" : "Solgte"} ${quantity.toLocaleString("nb-NO")} ${stock.name}.`;
  }

  const holdMatch = text.match(/(?:har|eier|sett)\s+(\d+(?:[.,]\d+)?)\s*(?:stk|aksjer)?/i);
  if (holdMatch) {
    const stock = await resolveName(text);
    if (!stock) return "Jeg fant ikke aksjen i meldingen.";
    const quantity = num(holdMatch[1]);
    const gavMatch = text.match(/(?:gav|kjøpt for|snitt)\s*(\d+(?:[.,]\d+)?)/i);
    const existing = (await getHoldings(owner)).find((h) => h.symbol === stock.symbol);
    const quote = await getQuote(stock.symbol);
    await setHolding(owner, {
      symbol: stock.symbol,
      name: stock.name,
      quantity,
      gav: gavMatch ? num(gavMatch[1]) : (existing?.gav ?? quote.last),
    });
    return `${stock.name} er satt til ${quantity.toLocaleString("nb-NO")} aksjer.`;
  }

  return "";
}

function looksLikeCommand(text: string): boolean {
  return /(tilgjengelig|kontant|saldo|utbytte|avkast|kjøpte|kjopt|kjøp|solgte|solgt|selg|har \d|eier \d|sett \d)/i.test(text);
}

async function portfolioBrief(owner: string): Promise<string> {
  const account = await ensureAccount(owner);
  const holdings = await getHoldings(owner);
  const quotes = await getQuotes(holdings.map((holding) => holding.symbol));
  const lines = holdings.map((holding) => {
    const quote = quotes[holding.symbol];
    const last = quote?.last ?? holding.gav;
    const change = quote ? `${quote.changePercent.toFixed(2)} % i dag` : "kurs ukjent";
    return `${holding.name} (${holding.symbol}): ${holding.quantity} stk, GAV ${holding.gav}, sist ${last}, ${change}, kjøpt ${holding.bought_on ?? "ukjent"}`;
  });
  return [`Tilgjengelig: ${account.cash} kr`, ...lines].join("\n");
}

function localRank(item: NewsItem, dayChange: number | null): { score: number; why: string } {
  const title = item.title.toLowerCase();
  let score = 28;
  const hits: string[] = [];
  const rules: Array<[RegExp, number, string]> = [
    [/resultat|kvartal|rapport|omsetning|inntjening|\beps\b/, 28, "kan påvirke inntjeningen"],
    [/kontrakt|ordre|avtale|oppkjøp|oppkjop|acquisition|fusjon|emisjon|issuance|shares|aksjer/, 26, "gjelder ordrer, aksjer eller eierskap"],
    [/produksjon|rekord|kapasitet|etterspørsel|ettersporsel|fripolis/, 22, "gjelder drift og fremtidig volum"],
    [/utbytte|tilbakekjøp|tilbakekjop/, 18, "gjelder utbetaling til eierne"],
    [/innbrudd|søksmål|soksmal|retten|lawsuit|bot|gransk|ulykke|stans/, 24, "er en risiko for selskapet"],
    [/anbefaling|kursmål|kursmal|oppjust|nedjust|avkastning|aksjen|videre opp|videre ned/, 16, "gjelder markedets syn på kursen"],
    [/teknisk analyse|boligpris/, -18, "sier lite om selskapets egen fremtid"],
  ];
  for (const [pattern, weight, why] of rules) {
    if (pattern.test(title)) {
      score += weight;
      hits.push(why);
    }
  }
  if (dayChange != null && Math.abs(dayChange) >= 2) score += 6;
  score = Math.max(1, Math.min(99, score));
  return { score, why: hits[0] ?? "har begrenset direkte betydning for kursen" };
}

export async function rankNews(
  owner: string,
  items: NewsItem[],
): Promise<Array<NewsItem & { relevance: number; why: string }>> {
  const capped = items.slice(0, 60);
  const holdings = await getHoldings(owner);
  const quotes = await getQuotes([...holdings.map((holding) => holding.symbol), ...capped.map((item) => item.symbol)]);
  const local = capped.map((item) => {
    const direct = localRank(item, quotes[item.symbol]?.changePercent ?? null);
    const linked = scoreForHoldings(item, holdings);
    if (item.symbol === "WORLD") return { ...item, relevance: linked.score, why: linked.why };
    const relevance = Math.max(direct.score, linked.score);
    return { ...item, relevance, why: linked.score >= direct.score ? linked.why : direct.why };
  });
  if (!aiConfigured() || capped.length === 0) {
    return local.sort((a, b) => b.relevance - a.relevance || b.published - a.published);
  }
  try {
    const payload = {
      holdings: holdings.map((holding) => ({
        symbol: holding.symbol,
        name: holding.name,
        quantity: holding.quantity,
        dayChange: quotes[holding.symbol]?.changePercent ?? null,
      })),
      news: capped.map((item) => ({
        id: item.id,
        symbol: item.symbol,
        name: item.name,
        title: item.title,
        publisher: item.publisher,
      })),
    };
    const raw = await complete([
      {
        role: "system",
        content:
          "Du sorterer nyheter for en aksjeeier. Gi bare JSON: en liste med {id, score, why}. score er 0-100. Ta med om brukeren eier selskapet, om selskapet i nyheten eier et selskap brukeren eier, datterselskaper, sektor som AI, kraft, forsvar, bank, energi og elektronikk, renter, krig, oppkjøp og hva nyheten kan bety for kurs og fremtid. why er én kort norsk setning. Ikke finn på eierskap som ikke er kjent.",
      },
      { role: "user", content: JSON.stringify(payload) },
    ]);
    const jsonText = raw.slice(raw.indexOf("["), raw.lastIndexOf("]") + 1);
    const parsed = JSON.parse(jsonText) as Array<{ id?: string; score?: number; why?: string }>;
    const byId = new Map(parsed.map((row) => [row.id, row]));
    return local
      .map((item) => {
        const hit = byId.get(item.id);
        const score = typeof hit?.score === "number" ? Math.max(0, Math.min(100, hit.score)) : item.relevance;
        const why = typeof hit?.why === "string" && hit.why.trim() ? hit.why.trim().slice(0, 180) : item.why;
        return { ...item, relevance: score, why };
      })
      .sort((a, b) => b.relevance - a.relevance || b.published - a.published);
  } catch {
    return local.sort((a, b) => b.relevance - a.relevance || b.published - a.published);
  }
}

function localChat(message: string, context: AskContext | null, brief: string, holdings: Awaited<ReturnType<typeof getHoldings>>): string {
  if (!context) {
    return `Jeg kan svare ut fra kontoen din.\n\n${brief}\n\nDu spurte: ${message}`;
  }
  const item = {
    id: "chat",
    title: `${context.title} ${context.detail} ${message}`,
    publisher: "",
    url: "",
    published: 0,
    symbol: context.symbol === "WORLD" ? "" : (context.symbol ?? ""),
    name: context.title,
  };
  const direct = localRank(item, null);
  const linked = scoreForHoldings(item, holdings);
  const ranked = linked.score >= direct.score ? linked : direct;
  const holding = context.symbol
    ? brief.split("\n").find((line) => line.includes(`(${context.symbol})`))
    : null;
  const weight = ranked.score >= 50 ? "Dette er verdt å følge for kursen." : "Dette ser ut til å bety mindre for kursen på kort sikt.";
  return `${context.title}\n\n${ranked.why[0].toUpperCase()}${ranked.why.slice(1)}. Jeg vurderer relevansen for kursen og fremtiden til ${ranked.score} av 100. ${weight}\n\n${holding ? `${holding}\n\n` : ""}Du kan spørre videre om risiko, kurs eller hva dette kan bety fremover.`;
}

export async function chatAssistant(
  owner: string,
  input: { message: string; history: ChatTurn[]; context: AskContext | null },
): Promise<string> {
  const message = input.message.trim().slice(0, 2000);
  if (!message) return "Skriv en kommentar eller et spørsmål.";
  if (looksLikeCommand(message)) {
    const updated = await handleAssistant(owner, message);
    if (updated) return updated;
  }
  const brief = await portfolioBrief(owner);
  const memory = await recentMemory(owner);
  const world = await getWorldNews().catch(() => []);
  const holdings = await getHoldings(owner);
  const worldBrief = world
    .map((item) => ({ item, rank: scoreForHoldings(item, holdings) }))
    .sort((a, b) => b.rank.score - a.rank.score)
    .slice(0, 8)
    .map((row) => `${row.item.title} (${row.rank.why})`)
    .join("\n");
  if (!aiConfigured()) {
    const reply = localChat(message, input.context, brief, holdings);
    await remember(owner, "chat", `${message} — ${reply.split("\n")[0]}`);
    return reply;
  }
  const history = input.history.slice(-12).map((turn) => ({
    role: turn.role === "you" ? ("user" as const) : ("assistant" as const),
    content: turn.text.slice(0, 2000),
  }));
  const context = input.context
    ? `Brukeren startet samtalen fra ${input.context.kind}: ${input.context.title}. ${input.context.detail}`
    : "Brukeren snakker med assistenten uten et bestemt utgangspunkt.";
  const reply = await complete([
    {
      role: "system",
      content:
        "Du er aksjeassistenten i den private appen Beholdning. Svar på norsk, som en vanlig chatbot, med vekt på aksjer, kurser, eierskap, sektorer og verdenshendelser. Bruk bare kurser og beholdning som står i konteksten. Ikke finn på tall eller eierskap. Bruk lagrede samtaler og tidligere observasjoner når de er relevante. Si når noe er usikkert. Du endrer ikke beholdningen selv.",
    },
    {
      role: "user",
      content: `Konto:\n${brief}\n\nVerdensnyheter:\n${worldBrief || "Ingen"}\n\nHusket:\n${memory.join("\n") || "Ingenting ennå"}\n\n${context}`,
    },
    ...history,
    { role: "user", content: message },
  ]);
  await remember(owner, "chat", `${message}`.slice(0, 240));
  return reply;
}

export async function learnFromMarket(owner: string): Promise<void> {
  if (await rememberedToday(owner, "marked")) return;
  const holdings = await getHoldings(owner);
  const quotes = await getQuotes(holdings.map((holding) => holding.symbol));
  const world = await getWorldNews();
  const moves = holdings
    .map((holding) => {
      const change = quotes[holding.symbol]?.changePercent;
      return `${holding.name} ${change == null ? "ukjent" : `${change.toFixed(2)} %`}`;
    })
    .join(", ");
  const top = world
    .map((item) => ({ item, rank: scoreForHoldings(item, holdings) }))
    .sort((a, b) => b.rank.score - a.rank.score)
    .slice(0, 4)
    .map((row) => row.item.title)
    .join(" | ");
  await remember(owner, "marked", `Kurser i dag: ${moves}. Mest relevante verdensnyheter: ${top}`);
}
