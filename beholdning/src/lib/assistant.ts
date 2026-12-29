import {
  getHoldings,
  recordDividend,
  setCash,
  setHolding,
  setReturn,
  trade,
} from "./portfolio";
import { getQuote, searchSymbols } from "./quotes";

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

  return "Jeg kan oppdatere kjøp, salg, antall, avkastning, utbytte og tilgjengelig beløp. Prøv for eksempel «solgte 1 DNB», «utbytte Hydro 40 kr» eller «tilgjengelig 4871».";
}
