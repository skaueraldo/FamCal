import { searchNews, type NewsItem } from "./market";

const UA = "Mozilla/5.0 (compatible; Beholdning/1.0)";

export type ArticleRead = {
  title: string;
  publisher: string;
  url: string;
  text: string;
  thin: boolean;
};

function publicHttp(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host === "::1") return null;
    if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchText(url: string, init?: RequestInit): Promise<{ url: string; text: string } | null> {
  const start = publicHttp(url);
  if (!start) return null;
  const response = await fetch(start, {
    ...init,
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", ...(init?.headers ?? {}) },
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) return null;
  const finalUrl = publicHttp(response.url)?.toString() ?? start.toString();
  const text = await response.text();
  return { url: finalUrl, text: text.slice(0, 1_500_000) };
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function meta(html: string, key: string): string {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const hit = html.match(pattern)?.[1];
    if (hit) return decodeEntities(hit).trim();
  }
  return "";
}

function visibleText(html: string, title: string): string {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const blocks = decodeEntities(
    cleaned
      .replace(/<\/(?:p|h1|h2|h3|div|li|section|article)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 70 && line.length < 700 && !/cookie|abonnement|nyhetsbrev|personopplysning|logg inn|vær varsom|copyright|redaktørplakat|aksjehandelstjeneste|investeringsrådgivning|^merk:|foto:/i.test(line))
    .filter((line) => !/^\d{1,2}\.\s*(jan|feb|mar|apr|mai|jun|jul|aug|sep|okt|nov|des)/i.test(line))
    .filter((line) => (line.match(/børs og marked|din økonomi|kontakt oss/gi) ?? []).length < 2);
  const words = title.toLowerCase().split(/[^a-zæøå0-9]+/).filter((word) => word.length > 3);
  const start = blocks.findIndex((line) => words.some((word) => line.toLowerCase().includes(word)));
  const window = blocks
    .slice(start >= 0 ? start : 0, (start >= 0 ? start : 0) + 8)
    .filter((line) => words.some((word) => line.toLowerCase().includes(word)));
  const unique: string[] = [];
  for (const line of window) {
    const key = line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (!unique.some((seen) => seen.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() === key)) unique.push(line);
    if (unique.join(" ").length > 2200) break;
  }
  return unique.join("\n\n");
}

export async function resolveNewsUrl(url: string): Promise<string> {
  if (!url.includes("news.google.com")) return publicHttp(url)?.toString() ?? url;
  const page = await fetchText(url).catch(() => null);
  if (!page) return url;
  const id = page.text.match(/data-n-a-id="([^"]+)"/)?.[1];
  const ts = page.text.match(/data-n-a-ts="([^"]+)"/)?.[1];
  const sg = page.text.match(/data-n-a-sg="([^"]+)"/)?.[1];
  if (!id || !ts || !sg) return page.url.includes("news.google.com") ? url : page.url;
  const payload = [
    "Fbv4je",
    `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],${JSON.stringify(id)},${ts},${JSON.stringify(sg)}]`,
    null,
    "generic",
  ];
  const response = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8", "user-agent": UA },
    body: new URLSearchParams({ "f.req": JSON.stringify([[payload]]) }),
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
  }).catch(() => null);
  if (!response?.ok) return url;
  const body = await response.text();
  const found = body.match(/garturlres\\",\\"(https?:[^\\"]+)/)?.[1] ?? body.match(/https?:\/\/(?!news\.google\.com)[^"\\]+/)?.[0];
  return found && publicHttp(found) ? found : url;
}

export async function readArticle(item: Pick<NewsItem, "title" | "publisher" | "url">): Promise<ArticleRead> {
  const resolved = await resolveNewsUrl(item.url).catch(() => item.url);
  const page = await fetchText(resolved).catch(() => null);
  const title = (page && (meta(page.text, "og:title") || meta(page.text, "twitter:title"))) || item.title;
  const description = page ? meta(page.text, "og:description") || meta(page.text, "description") : "";
  const body = page ? visibleText(page.text, title) : "";
  const text = [description && !body.includes(description) ? description : "", body]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 2400);
  return {
    title: title.replace(/\s+[-–|]\s+[^-–|]+$/, "").replace(/\u200e/g, "").trim() || item.title,
    publisher: item.publisher,
    url: page?.url && !page.url.includes("news.google.com") ? page.url : resolved,
    text,
    thin: text.length < 180,
  };
}

export async function readDeeper(item: Pick<NewsItem, "title" | "publisher" | "url">): Promise<{ main: ArticleRead; others: ArticleRead[] }> {
  const main = await readArticle(item);
  const query = main.title.split(/\s+/).slice(0, 8).join(" ");
  const keys = query.toLowerCase().split(/[^a-zæøå0-9]+/).filter((word) => word.length > 4).slice(0, 4);
  const related = (await searchNews(query).catch(() => []))
    .filter((hit) => hit.url !== item.url && hit.title !== item.title)
    .filter((hit) => keys.filter((word) => hit.title.toLowerCase().includes(word)).length >= 2)
    .slice(0, 3);
  const others: ArticleRead[] = [];
  for (const hit of related) {
    if (!main.thin && others.length >= 1) break;
    const read = await readArticle(hit).catch(() => null);
    if (read?.text) others.push(read);
    if (others.length >= 2) break;
  }
  return { main, others };
}
