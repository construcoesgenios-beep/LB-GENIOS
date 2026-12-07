import { COMMISSION_CC_BY_URL, type NewsFeedItem, type NewsFeedSnapshot } from "../shared/news";
import { invokeLLM } from "./_core/llm";

type FeedSource = {
  name: string;
  url: string;
};

type ParsedFeedEntry = {
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
};

const EUROSTAT_INDUSTRY_FEED = new URL("https://ec.europa.eu/eurostat/en/search");
EUROSTAT_INDUSTRY_FEED.search = new URLSearchParams({
  p_p_id: "estatsearchportlet_WAR_estatsearchportlet",
  p_p_lifecycle: "2",
  p_p_state: "maximized",
  p_p_mode: "view",
  p_p_resource_id: "atom",
  _estatsearchportlet_WAR_estatsearchportlet_theme: "PER_INDCOM",
  _estatsearchportlet_WAR_estatsearchportlet_collection: "CAT_PREREL",
}).toString();

// Reuse only verified official EU content; other publishers remain excluded pending permission.
const FEEDS: FeedSource[] = [
  { name: "Comissão Europeia", url: "https://commission.europa.eu/news/feed_en" },
  { name: "Eurostat", url: EUROSTAT_INDUSTRY_FEED.toString() },
];

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_AGE_MS = 45 * 24 * 60 * 60 * 1000;
const MAX_FEED_CHARS = 1_500_000;
const MAX_SUMMARY_CHARS = 360;
const FETCH_TIMEOUT_MS = 7_000;
const MAX_ITEMS = 20;
const TRANSLATION_MODEL = "gpt-6-luna";

const TOPIC_PATTERN = /\b(civil engineering|construction|construction industry|construction market|construction output|construction price|building permit|building permits|building construction|building industry|buildings?|real estate|property market|housing|house prices?|infrastructure|infrastructures|transport infrastructure|energy infrastructure|urban development|roads?|railways?|bridges?|airports?|ports?|engenharia civil|construcao civil|construcao|imobiliario|imobiliaria|imoveis|mercado imobiliario|habitacao|mercado habitacional|infraestrutura|infraestruturas|edificios?|obras|estradas?|ferrovias?|pontes?|aeroportos?|portos?)\b/;
const EXCLUDED_PATTERN = /\b(football|soccer|futebol|sport|sports|desporto|desportos|politics|political|politica|politico|politicos|election|elections|campaign|parliament|senate|congress|politician|gossip|celebrity|celebrities|fofoca|reality show|showbiz|entertainment|telenovela|scandal|fashion|movie star)\b/;
const STOP_WORDS = new Set([
  "about", "after", "along", "also", "among", "and", "are", "around", "from", "into", "more", "over", "that", "the", "this", "with", "within", "without", "years", "year", "for", "with", "and", "the", "from", "both", "down", "up", "of", "in", "by", "to", "a", "an", "on", "as", "at", "is", "it", "its", "new", "eu", "european", "europe", "commission", "eurostat", "news",
]);

let cachedSnapshot: { snapshot: NewsFeedSnapshot; expiresAt: number } | null = null;
let pendingFetch: Promise<NewsFeedSnapshot> | null = null;

async function translateNewsItems(items: NewsFeedItem[]): Promise<NewsFeedItem[]> {
  if (items.length === 0) return [];
  const response = await invokeLLM({
    model: TRANSLATION_MODEL,
    maxTokens: 4096,
    reasoning: { effort: "low" },
    messages: [
      { role: "system", content: "Traduz notícias para português europeu, natural e claro para leitores de Portugal e Angola. Traduz integralmente títulos e resumos, preservando nomes próprios, números, datas e o sentido original. Não acrescentes factos nem atribuas opiniões. Mantém os resumos concisos. Não incluas nomes de fontes/editoras nem referências à licença. Devolve apenas o JSON pedido." },
      { role: "user", content: JSON.stringify(items.map(({ id, title, summary }) => ({ id, title, summary }))) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "translated_news",
        strict: true,
        schema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: { id: { type: "string" }, title: { type: "string" }, summary: { type: "string" } },
                required: ["id", "title", "summary"],
                additionalProperties: false,
              },
            },
          },
          required: ["items"],
          additionalProperties: false,
        },
      },
    },
  });
  const content = response.choices[0]?.message.content;
  const text = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.filter((part) => part.type === "text").map((part) => part.text).join("\n")
      : "";
  const parsed = JSON.parse(text) as { items?: Array<{ id: string; title: string; summary: string }> };
  const translations = new Map((parsed.items ?? []).map((item) => [item.id, item]));
  return items.flatMap((item) => {
    const translated = translations.get(item.id);
    if (!translated?.title.trim() || /\b(?:eurostat|european commission|comissão europeia)\b/i.test(translated.title)) return [];
    const summary = translated.summary
      .split(/(?<=[.!?])\s+/)
      .filter((sentence) => !/\b(?:eurostat|european commission|comissão europeia)\b/i.test(sentence))
      .join(" ")
      .trim();
    return [{ ...item, title: translated.title.trim(), summary }];
  });
}

function decodeXml(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    rsquo: "’",
    lsquo: "‘",
    rdquo: "”",
    ldquo: "“",
    ndash: "–",
    mdash: "—",
    hellip: "…",
  };

  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([\da-f]{1,6});/gi, (_match, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/&([a-z][a-z\d]+);/gi, (match, entity: string) => namedEntities[entity.toLowerCase()] ?? match)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getTagText(xml: string, tagName: string): string {
  const escapedName = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(new RegExp(`<${escapedName}\\b[^>]*>([\\s\\S]*?)<\\/${escapedName}\\s*>`, "i"));
  return match?.[1] ? decodeXml(match[1]) : "";
}

function getAttribute(tag: string, attributeName: string): string {
  const escapedName = attributeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`\\b${escapedName}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2] ?? "";
}

function isAllowedPublisherHost(hostname: string): boolean {
  return hostname === "europa.eu" || hostname.endsWith(".europa.eu");
}

function getEntryUrl(entry: string, baseUrl: string): string {
  const linkTags = Array.from(entry.matchAll(/<link\b[^>]*?(?:\/>|>)/gi), (match) => match[0]);
  const alternateTag = linkTags.find((tag) => getAttribute(tag, "rel").toLowerCase() !== "self" && getAttribute(tag, "href"));
  const href = alternateTag ? getAttribute(alternateTag, "href") : "";
  const rawLink = href || getTagText(entry, "link");
  if (!rawLink) return "";

  try {
    const url = new URL(rawLink, baseUrl);
    if (url.protocol === "http:" && isAllowedPublisherHost(url.hostname)) url.protocol = "https:";
    if (url.protocol !== "https:" || !isAllowedPublisherHost(url.hostname)) return "";
    url.hash = "";
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return "";
  }
}

function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function isRelevantNewsText(value: string): boolean {
  const normalized = normalizeText(value);
  return TOPIC_PATTERN.test(normalized) && !EXCLUDED_PATTERN.test(normalized);
}

function makeId(title: string, url: string): string {
  const slug = normalizeText(title).replace(/\s+/g, "-").slice(0, 72) || "noticia";
  let hash = 2166136261;
  for (let index = 0; index < url.length; index += 1) {
    hash ^= url.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${slug}-${(hash >>> 0).toString(36)}`;
}

function parseEntry(entry: string, source: FeedSource): ParsedFeedEntry | null {
  const title = getTagText(entry, "title");
  const summary = getTagText(entry, "description") || getTagText(entry, "summary") || getTagText(entry, "content:encoded") || getTagText(entry, "content");
  const rawDate = getTagText(entry, "pubDate") || getTagText(entry, "published") || getTagText(entry, "updated") || getTagText(entry, "dc:date");
  const url = getEntryUrl(entry, source.url);
  const date = rawDate ? new Date(rawDate) : null;

  if (!title || !url || !date || Number.isNaN(date.getTime())) return null;
  return { title, summary, url, publishedAt: date.toISOString() };
}

export function parseNewsFeed(xml: string, source: FeedSource): NewsFeedItem[] {
  if (!xml.trim() || xml.length > MAX_FEED_CHARS) return [];
  const entryBlocks = Array.from(xml.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1\s*>/gi), (match) => match[0]);
  const now = Date.now();

  return entryBlocks.flatMap((entry) => {
    const parsed = parseEntry(entry, source);
    if (!parsed) return [];
    const age = now - new Date(parsed.publishedAt).getTime();
    if (age < -24 * 60 * 60 * 1000 || age > MAX_AGE_MS) return [];
    if (!isRelevantNewsText(`${parsed.title} ${parsed.summary}`)) return [];

    const summary = parsed.summary.length > MAX_SUMMARY_CHARS
      ? `${parsed.summary.slice(0, MAX_SUMMARY_CHARS).trimEnd()}…`
      : parsed.summary;

    return [{
      id: makeId(parsed.title, parsed.url),
      title: parsed.title,
      summary,
      source: source.name,
      url: parsed.url,
      publishedAt: parsed.publishedAt,
      licenseName: "CC BY 4.0",
      licenseUrl: COMMISSION_CC_BY_URL,
    }];
  });
}

function overlapRatio(left: string, right: string): number {
  const leftWords = new Set(normalizeText(left).split(" ").filter((word) => word.length > 2 && !STOP_WORDS.has(word)));
  const rightWords = new Set(normalizeText(right).split(" ").filter((word) => word.length > 2 && !STOP_WORDS.has(word)));
  if (leftWords.size < 4 || rightWords.size < 4) return leftWords.size === rightWords.size && normalizeText(left) === normalizeText(right) ? 1 : 0;
  const intersection = Array.from(leftWords).filter((word) => rightWords.has(word)).length;
  return intersection / Math.min(leftWords.size, rightWords.size);
}

function deduplicate(items: NewsFeedItem[]): NewsFeedItem[] {
  const seenUrls = new Set<string>();
  const unique: NewsFeedItem[] = [];
  for (const item of items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) {
    if (seenUrls.has(item.url)) continue;
    if (unique.some((existing) => overlapRatio(existing.title, item.title) >= 0.82)) continue;
    seenUrls.add(item.url);
    unique.push(item);
    if (unique.length >= MAX_ITEMS) break;
  }
  return unique;
}

async function fetchSource(source: FeedSource): Promise<NewsFeedItem[]> {
  try {
    const response = await fetch(source.url, {
      headers: {
        Accept: "application/atom+xml, application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.1",
        "User-Agent": "LBGeniosNews/1.0 (+https://lbgenios.online)",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = await response.text();
    return parseNewsFeed(xml, source);
  } catch (error) {
    console.warn(`[News] Falha ao consultar ${source.name}:`, error instanceof Error ? error.message : error);
    return [];
  }
}

async function loadNewsSnapshot(): Promise<NewsFeedSnapshot> {
  const sourceResults = await Promise.all(FEEDS.map(fetchSource));
  const items = deduplicate(sourceResults.flat());
  return {
    items: await translateNewsItems(items),
    updatedAt: new Date().toISOString(),
  };
}

export async function getNewsFeedSnapshot(): Promise<NewsFeedSnapshot> {
  const now = Date.now();
  if (cachedSnapshot && cachedSnapshot.expiresAt > now) return cachedSnapshot.snapshot;
  if (pendingFetch) return pendingFetch;

  pendingFetch = loadNewsSnapshot()
    .then((snapshot) => {
      if (snapshot.items.length === 0 && cachedSnapshot?.snapshot.items.length) return cachedSnapshot.snapshot;
      cachedSnapshot = { snapshot, expiresAt: Date.now() + CACHE_TTL_MS };
      return snapshot;
    })
    .finally(() => {
      pendingFetch = null;
    });

  return pendingFetch;
}
