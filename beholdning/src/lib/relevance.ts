import type { HoldingRow } from "./portfolio";
import type { NewsItem } from "./market";

type Exposure = {
  symbol: string;
  names: string[];
  owns: string[];
  sectors: string[];
};

const EXPOSURE: Exposure[] = [
  {
    symbol: "DNB.OL",
    names: ["dnb", "dnb bank", "dnb carnegie", "sbanken"],
    owns: ["dnb carnegie", "sbanken"],
    sectors: ["bank", "rente", "kreditt", "boliglån", "finans", "norsk økonomi"],
  },
  {
    symbol: "ENDUR.OL",
    names: ["endúr", "endur"],
    owns: ["notech"],
    sectors: ["offshore", "olje", "subsea", "energi", "service"],
  },
  {
    symbol: "KIT.OL",
    names: ["kitron"],
    owns: [],
    sectors: ["elektronikk", "halvleder", "nvidia", "chip", "forsvar", "ai", "kunstig intelligens", "datasenter"],
  },
  {
    symbol: "KOG.OL",
    names: ["kongsberg", "kongsberg gruppen", "kongsberg maritime", "kongsberg defence"],
    owns: ["kongsberg maritime", "kongsberg defence", "kongsberg digital"],
    sectors: ["forsvar", "krig", "war", "maritime", "rom", "space", "spacex", "satellitt"],
  },
  {
    symbol: "NHY.OL",
    names: ["hydro", "norsk hydro"],
    owns: ["hydro energi"],
    sectors: ["aluminium", "aluminum", "kraft", "elektrisitet", "strøm", "energi", "vannkraft", "datasenter"],
  },
  {
    symbol: "STB.OL",
    names: ["storebrand"],
    owns: ["storebrand asset"],
    sectors: ["pensjon", "forsikring", "rente", "fond", "aksjemarked", "finans"],
  },
];

function textOf(item: NewsItem): string {
  const title = item.title.replace(/\s+-\s+[^-]+$/, "");
  return `${title} ${item.symbol === "WORLD" ? "" : item.name}`.toLowerCase();
}

function mentions(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-zæøå0-9])${escaped}(?:$|[^a-zæøå0-9])`, "i").test(text);
}

export function scoreForHoldings(item: NewsItem, holdings: HoldingRow[]): { score: number; why: string } {
  const text = textOf(item);
  const owned = new Set(holdings.map((holding) => holding.symbol));
  let score = 8;
  const reasons: string[] = [];

  for (const exposure of EXPOSURE) {
    if (!owned.has(exposure.symbol)) continue;
    const holding = holdings.find((row) => row.symbol === exposure.symbol);
    const label = holding?.name ?? exposure.symbol;
    if (item.symbol === exposure.symbol || exposure.names.some((name) => mentions(text, name))) {
      score += 48;
      reasons.push(`du eier ${label}`);
      continue;
    }
    if (exposure.owns.some((name) => mentions(text, name))) {
      score += 36;
      reasons.push(`${label} eier eller driver dette`);
      continue;
    }
    const sectorHits = exposure.sectors.filter((sector) => mentions(text, sector));
    if (sectorHits.length) {
      score += Math.min(28, 12 + sectorHits.length * 6);
      reasons.push(`${label} er eksponert mot ${sectorHits[0]}`);
    }
  }

  if (/krig|\bwar\b|angrep|attack|strike|sanksjon|sanction|cuba/.test(text) && owned.has("KOG.OL")) {
    score += 28;
    reasons.push("uro kan påvirke forsvar og risiko");
  }
  if (/claude|anthropic|openai|kunstig intelligens|\bai\b|nvidia|\bmodell\b|\bmodel\b/.test(text)) {
    if (owned.has("KIT.OL")) {
      score += 16;
      reasons.push("AI-nyheter kan påvirke elektronikk og Kitron");
    }
    if (owned.has("NHY.OL")) {
      score += 14;
      reasons.push("mer AI-bruk kan øke kraftbehovet til Hydro");
    }
  }
  if (/spacex|starship|rakett|rocket/.test(text) && owned.has("KOG.OL")) {
    score += 18;
    reasons.push("romfart ligger nær Kongsbergs markeder");
  }
  if (/rente|interest rate|sentralbank/.test(text) && (owned.has("DNB.OL") || owned.has("STB.OL"))) {
    score += 10;
    reasons.push("renter treffer bank og pensjon");
  }
  if (/olje|oil|gass|gas/.test(text) && (owned.has("ENDUR.OL") || owned.has("NHY.OL"))) {
    score += 8;
    reasons.push("energi påvirker Endúr og Hydro");
  }

  if (/resultat|kvartal|rapport|kontrakt|oppkjøp|acquisition|utbytte/.test(text)) score += 8;
  score = Math.max(1, Math.min(99, score));
  const subject = holdings.find((holding) => holding.symbol === item.symbol);
  const subjectWhy = subject ? `du eier ${subject.name}` : "";
  const ordered = subjectWhy ? [subjectWhy, ...reasons.filter((reason) => reason !== subjectWhy)] : reasons;
  return { score, why: ordered[0] ?? "har svak direkte kobling til aksjene du eier" };
}
