const TRANSLATION_ENDPOINT = "https://api.mymemory.translated.net/get";
const MAX_SEGMENT_BYTES = 470;
const CONTACT_EMAIL = "contacto@lbgenios.online";
const TRANSLATION_CACHE = new Map<string, string>();

function splitLongToken(token: string, maxBytes: number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const character of Array.from(token)) {
    if (current && new TextEncoder().encode(current + character).length > maxBytes) {
      chunks.push(current);
      current = "";
    }
    current += character;
  }
  if (current) chunks.push(current);
  return chunks;
}

export function splitTranslationSegments(text: string, maxBytes = MAX_SEGMENT_BYTES): string[] {
  const protectedDecimals = text.replace(/(\d)\.(?=\d)/g, "$1\uE000");
  const sentences = (protectedDecimals.match(/[^.!?]+[.!?]*|[^.!?]+$/g) ?? [protectedDecimals])
    .map((sentence) => sentence.replace(/\uE000/g, "."));
  const segments: string[] = [];

  for (const sentence of sentences.map((part) => part.trim()).filter(Boolean)) {
    if (new TextEncoder().encode(sentence).length <= maxBytes) {
      segments.push(sentence);
      continue;
    }

    let current = "";
    for (const word of sentence.split(/\s+/)) {
      if (new TextEncoder().encode(word).length > maxBytes) {
        if (current) segments.push(current);
        segments.push(...splitLongToken(word, maxBytes));
        current = "";
        continue;
      }
      const candidate = current ? `${current} ${word}` : word;
      if (new TextEncoder().encode(candidate).length <= maxBytes) {
        current = candidate;
      } else {
        if (current) segments.push(current);
        current = word;
      }
    }
    if (current) segments.push(current);
  }

  return segments;
}

export function containsEnglishMarkers(text: string): boolean {
  const markers = text.match(/\b(?:the|and|according|compared|increased|decreased|construction output|real estate|building permits|rose|fell|has been|were|industry)\b/gi) ?? [];
  return markers.length >= 2 || /\b(?:according to|construction output|real estate market|building permits)\b/i.test(text);
}

export function isUsableTranslation(original: string, translated: string | null | undefined): translated is string {
  return Boolean(
    translated?.trim()
    && translated.trim().toLocaleLowerCase() !== original.trim().toLocaleLowerCase()
    && !containsEnglishMarkers(translated),
  );
}

export function removePublisherMentions(text: string): string {
  return text
    .replace(/\b(?:do|da)\s+Eurostat(?:,?\s+(?:o\s+)?(?:serviço|organismo|gabinete)(?:\s+de estatística)?\s+da\s+(?:União Europeia|UE))?/gi, "")
    .replace(/\bEurostat\b/gi, "")
    .replace(/\b(?:Comissão Europeia|European Commission|BBC|CNN|Euronews)\b/gi, "")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s+(?:do|da|de)\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function translateSegment(segment: string): Promise<string | null> {
  const cacheKey = `${segment}\u0000en|pt-PT`;
  const cached = TRANSLATION_CACHE.get(cacheKey);
  if (cached) return cached;

  const url = new URL(TRANSLATION_ENDPOINT);
  url.searchParams.set("q", segment);
  url.searchParams.set("langpair", "en|pt-PT");
  url.searchParams.set("de", CONTACT_EMAIL);

  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "LBGeniosNews/1.0 (+https://lbgenios.online)" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Translation service HTTP ${response.status}`);

  const result = await response.json() as {
    responseStatus?: number;
    responseDetails?: string;
    responseData?: { translatedText?: string };
  };
  const translated = result.responseData?.translatedText?.trim();
  if (result.responseStatus !== 200 || !translated || containsEnglishMarkers(translated)) return null;

  TRANSLATION_CACHE.set(cacheKey, translated);
  if (TRANSLATION_CACHE.size > 1_000) {
    const oldestKey = TRANSLATION_CACHE.keys().next().value;
    if (oldestKey) TRANSLATION_CACHE.delete(oldestKey);
  }
  return translated;
}

export async function translateNewsText(text: string): Promise<string | null> {
  const segments = splitTranslationSegments(text);
  if (segments.length === 0) return "";

  const translatedSegments: string[] = [];
  for (const segment of segments) {
    const translated = await translateSegment(segment);
    if (!translated) return null;
    translatedSegments.push(translated);
  }

  return translatedSegments.join(" ").replace(/\s+/g, " ").trim();
}
