import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

export type VisualStyleId =
  | 'Cinematic Realism'
  | '3D Unreal Render'
  | 'Dark Thriller Noir'
  | 'Sci-Fi Neon'
  | 'Dramatic Documentary';

const APP_USER_AGENT =
  'AgentCityGlobal/1.0 (https://github.com/yishaim2-gif/agent-city-global; web-app)';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'your',
  'about', 'vertical', 'cinematic', 'realistic', 'hyper', 'photography', 'photo',
  'dramatic', 'lighting', 'text', 'watermark', 'ratio', 'aspect', 'style', 'shot',
  'ultra', 'detailed', '4k', '8k', 'hdr', 'depth', 'field', 'close', 'wide',
  'scene', 'image', 'no', 'on', 'in', 'of', 'to', 'a', 'an', 'is', 'are', 'at',
  'render', 'unreal', 'engine', 'neon', 'noir', 'documentary', 'film', 'grain',
  'sharp', 'contrast', 'color', 'grading', 'lens', 'opening', 'illustrating',
  'intense', 'volumetric', 'light', 'rays', 'deep', 'atmosphere', 'moody',
  'environment', 'glowing', 'particles', 'perspective', 'crisp', 'rim', 'prism',
  'reflections', 'reveal', 'suspended', 'atmospheric', 'breathtaking', 'scale',
  'focus', 'photorealistic', 'why', 'what', 'how', 'nobody', 'actually', 'every',
  'most', 'people', 'rule', 'rules', 'truth', 'secret', 'secrets', 'hidden',
]);

// Aggressive filter blocking celebrities, posters, old decades, insects, logos, B&W, scans
const BANNED_IMAGE_TERMS = [
  '.svg', 'svg', 'map', 'diagram', 'chart', 'graph', 'logo', 'icon', 'flag',
  'coat_of_arms', 'coat of arms', 'seal', 'emblem', 'cartoon', 'vector',
  'schema', 'blueprint', 'infographic', 'table', 'timeline', 'stamp', 'plaque',
  'disambig', 'commons-logo', 'question_book', 'ambox', 'wiki_letter',
  'black_and_white', 'black and white', 'monochrome', 'grayscale', 'greyscale',
  'b&w', 'sepia', 'engraving', 'etching', 'woodcut', 'lithograph',
  'manuscript', 'document', 'newspaper', 'signature', 'screenshot',
  'book_cover', 'frontispiece', 'herbarium', 'text_page', 'scan_of',
  'archive', 'vintage', 'painting', 'drawing', 'sketch', 'plate_', 'figure_',
  'fig.', 'old_photo', 'historic_photo', 'retro_photo', 'newspaper_clipping',
  // Block posters, movies, albums, celebrities, people
  'poster', 'movie', 'film_poster', 'album', 'soundtrack', 'cd_cover',
  'dvd', 'vhs', 'vinyl', 'concert', 'singer', 'actor', 'actress', 'musician',
  'celebrity', 'rapper', 'band', 'michael_jackson', 'michael jackson',
  'jackson', 'elvis', 'beatles', 'hollywood', 'premiere', 'magazine', 'comic',
  // Block old decades
  '1890', '1900', '1910', '1920', '1930', '1940', '1950', '1960', '1970', '1980',
  '1920s', '1930s', '1940s', '1950s', '1960s', '1970s', '1980s',
  // Block random insects/bugs that hijack keyword searches
  'beetle', 'insect', 'caterpillar', 'moth', 'butterfly', 'larva', 'worm',
  'spider', 'cockroach', 'ant_', 'grasshopper', 'wasp', 'bug', 'fly_',
  'watermark', 'shutterstock', 'getty', 'istock', 'dreamstime', 'alamy',
];

const CATEGORY_CLEAN_KEYWORDS: Record<string, string[]> = {
  'Psychology Facts': ['Human brain', 'Neuron', 'Human eye', 'Cerebral cortex'],
  'Mind-Blowing Science': ['Lightning', 'Crystal', 'Aurora', 'Prism'],
  'Space Mysteries': ['Black hole', 'Milky Way', 'Nebula', 'Galaxy'],
  'History Secrets': ['Great Pyramid of Giza', 'Colosseum', 'Parthenon', 'Petra'],
  'AI and Tech': ['Quantum computing', 'Supercomputer', 'Microprocessor', 'Data center'],
  'Stoic Life Rules': ['Marcus Aurelius', 'Pantheon, Rome', 'Parthenon', 'Seneca the Younger'],
  'Hidden Human Body Facts': ['Human eye', 'Human heart', 'DNA', 'Red blood cell'],
  'Billionaire Habits': ['Manhattan', 'New York City', 'Skyscraper', 'Financial District'],
};

const CATEGORY_FALLBACK_OPENVERSE_QUERIES: Record<string, string[]> = {
  'Psychology Facts': ['open doorway hallway', 'human eye macro', 'city night crowd'],
  'Mind-Blowing Science': ['lightning night sky', 'crystal light macro', 'water splash studio'],
  'Space Mysteries': ['milky way stars', 'deep space nebula', 'night sky telescope'],
  'History Secrets': ['egypt pyramid sunset', 'roman colosseum night', 'ancient stone temple'],
  'AI and Tech': ['server room blue', 'microchip macro circuit', 'neon fiber optic'],
  'Stoic Life Rules': ['marble statue dramatic', 'mountain peak sunrise', 'ocean cliff sunset'],
  'Hidden Human Body Facts': ['human eye iris', 'runner sunrise track', 'blue laboratory light'],
  'Billionaire Habits': ['manhattan skyline night', 'minimalist desk coffee', 'luxury wristwatch macro'],
};

const ALLOWED_PROXY_HOSTS = new Set([
  'images-assets.nasa.gov',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'images.pexels.com',
  'image.pollinations.ai',
  'live.staticflickr.com',
  'images.unsplash.com',
  'picsum.photos',
]);

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  source: string;
  originUrl: string;
}

const MAX_CACHE_SIZE = 40;
const imageCache = new Map<string, CachedImage>();

// Server-side batch deduplication so parallel scene fetches never pick the same URL
const MAX_BATCHES = 50;
const batchUsedUrls = new Map<string, Set<string>>();

let pollinationsCooldownUntil = 0;

function cacheGet(key: string): CachedImage | null {
  const entry = imageCache.get(key);
  if (!entry) return null;
  imageCache.delete(key);
  imageCache.set(key, entry);
  return entry;
}

function cacheSet(key: string, value: CachedImage): void {
  if (imageCache.has(key)) {
    imageCache.delete(key);
  } else if (imageCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey !== undefined) imageCache.delete(oldestKey);
  }
  imageCache.set(key, value);
}

function getBatchSet(batchId: string | null): Set<string> {
  if (!batchId) return new Set();
  let set = batchUsedUrls.get(batchId);
  if (!set) {
    if (batchUsedUrls.size >= MAX_BATCHES) {
      const oldest = batchUsedUrls.keys().next().value;
      if (oldest !== undefined) batchUsedUrls.delete(oldest);
    }
    set = new Set<string>();
    batchUsedUrls.set(batchId, set);
  }
  return set;
}

function markUrlUsed(batchId: string | null, url: string): void {
  if (!batchId || !url) return;
  getBatchSet(batchId).add(url);
}

function resolveStyle(rawStyle: string | null): VisualStyleId {
  const allowed: VisualStyleId[] = [
    'Cinematic Realism',
    '3D Unreal Render',
    'Dark Thriller Noir',
    'Sci-Fi Neon',
    'Dramatic Documentary',
  ];
  if (rawStyle && allowed.includes(rawStyle as VisualStyleId)) {
    return rawStyle as VisualStyleId;
  }
  return 'Cinematic Realism';
}

function extractConcreteQuery(searchQuery: string, prompt: string, category: string): string {
  const cleanSearch = searchQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 3)
    .join(' ');
  if (cleanSearch.length >= 4) return cleanSearch;

  const fromPrompt = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 3)
    .join(' ');
  if (fromPrompt.length >= 4) return fromPrompt;

  return CATEGORY_FALLBACK_OPENVERSE_QUERIES[category]?.[0] || 'city night light';
}

function hashSeed(seed: string): number {
  return Math.abs(
    seed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 0)
  );
}

function isCleanPhotoUrl(url: string, title = '', description = ''): boolean {
  const lower = `${url} ${title} ${description}`.toLowerCase();
  if (BANNED_IMAGE_TERMS.some((term) => lower.includes(term))) {
    return false;
  }
  return true;
}

function scorePortraitFit(width: number, height: number): number {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const ratio = w / h;
  const ratioDistance = Math.abs(ratio - 9 / 16);
  const orientationScore = Math.max(0, 100 - ratioDistance * 60);
  const portraitBonus = h >= w ? 25 : 0;
  const resScore = Math.min(25, (Math.min(1600, Math.max(w, h)) / 1600) * 25);
  return orientationScore + portraitBonus + resScore;
}

function isAllowedProxyUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function fetchImageBytes(
  url: string,
  timeoutMs: number,
  headers: Record<string, string>
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
    if (
      contentType !== 'image/jpeg' &&
      contentType !== 'image/jpg' &&
      contentType !== 'image/png' &&
      contentType !== 'image/webp'
    ) {
      return null;
    }

    const arr = await res.arrayBuffer();
    if (arr.byteLength < 8000) return null;
    return { buffer: Buffer.from(arr), contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromPollinations(
  rawPrompt: string,
  style: VisualStyleId,
  seed: string
): Promise<CachedImage | null> {
  const apiKey = process.env.POLLINATIONS_API_KEY?.trim();
  if (!apiKey && Date.now() < pollinationsCooldownUntil) {
    return null;
  }

  const compactPrompt = rawPrompt.trim().slice(0, 180);
  const styleHint =
    style === 'Cinematic Realism' ? 'cinematic photo 9:16 no text' : `${style} 9:16 no text`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    `${compactPrompt}, ${styleHint}`
  )}?width=576&height=1024&nologo=true&seed=${encodeURIComponent(seed)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 11000);
  try {
    const headers: Record<string, string> = {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/webp,image/png',
    };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(url, { signal: controller.signal, headers });
    if (res.status === 402 || res.status === 429) {
      pollinationsCooldownUntil = Date.now() + 45_000;
      return null;
    }
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
    if (!contentType.startsWith('image/') || contentType.includes('svg')) return null;

    const arr = await res.arrayBuffer();
    if (arr.byteLength < 8000) return null;
    return {
      buffer: Buffer.from(arr),
      contentType,
      source: 'Pollinations-AI',
      originUrl: url,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface PexelsPhoto {
  src?: {
    large2x?: string;
    portrait?: string;
    large?: string;
  };
}

async function fetchFromPexels(
  query: string,
  seed: string,
  excluded: Set<string>
): Promise<CachedImage | null> {
  const apiKey = process.env.PEXELS_API_KEY?.trim();
  if (!apiKey) return null;

  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(
    query
  )}&orientation=portrait&per_page=12`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Authorization: apiKey, 'User-Agent': APP_USER_AGENT },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { photos?: PexelsPhoto[] };
    const candidates = (data.photos ?? [])
      .map((p) => p.src?.portrait || p.src?.large2x || p.src?.large || '')
      .filter((u) => u && !excluded.has(u));
    if (candidates.length === 0) return null;

    const chosenUrl = candidates[hashSeed(seed) % candidates.length];
    const img = await fetchImageBytes(chosenUrl, 8000, {
      Accept: 'image/jpeg,image/webp,image/*',
    });
    if (!img) return null;
    return { ...img, source: 'Pexels-Photo', originUrl: chosenUrl };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface OpenverseResult {
  url?: string;
  title?: string;
  width?: number;
  height?: number;
  category?: string;
}

async function fetchFromOpenverse(
  query: string,
  category: string,
  seed: string,
  excluded: Set<string>
): Promise<CachedImage | null> {
  const fallbackList = CATEGORY_FALLBACK_OPENVERSE_QUERIES[category] ?? ['city night light'];
  const queries = Array.from(new Set([query, ...fallbackList]));

  for (const q of queries) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const apiUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
        q
      )}&extension=jpg&page_size=15`;
      const res = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': APP_USER_AGENT },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { results?: OpenverseResult[] };
      const candidates = (json.results ?? []).filter((r) => {
        if (!r.url || !r.url.startsWith('https://')) return false;
        if (excluded.has(r.url)) return false;
        if ((r.width ?? 0) < 550) return false;
        if (r.category && r.category !== 'photograph') return false;
        return isCleanPhotoUrl(r.url, r.title || '');
      });
      if (candidates.length === 0) continue;

      candidates.sort(
        (a, b) =>
          scorePortraitFit(b.width ?? 1, b.height ?? 1) -
          scorePortraitFit(a.width ?? 1, a.height ?? 1)
      );
      const topPool = candidates.slice(0, Math.min(5, candidates.length));
      const startIdx = hashSeed(seed) % topPool.length;

      for (let i = 0; i < topPool.length; i += 1) {
        const chosen = topPool[(startIdx + i) % topPool.length];
        if (!chosen.url || excluded.has(chosen.url)) continue;
        const img = await fetchImageBytes(chosen.url, 7000, {
          'User-Agent': APP_USER_AGENT,
          Accept: 'image/jpeg,image/png,image/webp',
        });
        if (img) {
          return { ...img, source: 'Openverse-Photo', originUrl: chosen.url };
        }
      }
    } catch {
      // Try next concrete query
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

interface NasaSearchItem {
  data?: Array<{ title?: string; description?: string }>;
  links?: Array<{ href?: string; rel?: string; render?: string }>;
}

async function fetchFromNasa(
  query: string,
  seed: string,
  excluded: Set<string>
): Promise<CachedImage | null> {
  const attempts = [query, 'deep space nebula galaxy'];
  for (const q of attempts) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
      const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(
        q
      )}&media_type=image&page_size=12`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': APP_USER_AGENT },
      });
      if (!res.ok) continue;

      const json = (await res.json()) as {
        collection?: { items?: NasaSearchItem[] };
      };
      const items = (json.collection?.items ?? []).filter((item) => {
        const href = item.links?.find((l) => l.rel === 'preview' || l.render === 'image')?.href;
        const title = item.data?.[0]?.title || '';
        const desc = item.data?.[0]?.description || '';
        return Boolean(href && !excluded.has(href) && isCleanPhotoUrl(href, title, desc));
      });
      if (items.length === 0) continue;

      const chosen = items[hashSeed(seed) % items.length];
      const imageUrl = chosen.links?.find((l) => l.rel === 'preview' || l.render === 'image')?.href;
      if (!imageUrl) continue;

      const img = await fetchImageBytes(imageUrl, 7500, {
        'User-Agent': APP_USER_AGENT,
        Accept: 'image/jpeg,image/png,image/webp',
      });
      if (img) return { ...img, source: 'NASA-Photo', originUrl: imageUrl };
    } catch {
      // Try next query
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

interface WikimediaCommonsPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    width?: number;
    height?: number;
  }>;
}

async function fetchFromWikimediaCommons(
  query: string,
  seed: string,
  excluded: Set<string>
): Promise<CachedImage | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(
      `${query} filetype:bitmap`
    )}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1600&format=json`;
    const searchRes = await fetch(apiUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': APP_USER_AGENT },
    });
    if (!searchRes.ok) return null;

    const json = (await searchRes.json()) as {
      error?: { code?: string };
      query?: { pages?: Record<string, WikimediaCommonsPage> };
    };
    if (json.error?.code === 'cirrussearch-too-busy-error') return null;

    const candidates = Object.values(json.query?.pages ?? {})
      .map((p) => ({ title: p.title || '', info: p.imageinfo?.[0] }))
      .filter((item): item is { title: string; info: NonNullable<typeof item.info> } => {
        const i = item.info;
        if (!i) return false;
        if (i.mime !== 'image/jpeg' && i.mime !== 'image/png' && i.mime !== 'image/webp') {
          return false;
        }
        if ((i.width ?? 0) < 600) return false;
        const imgUrl = i.thumburl || i.url || '';
        return Boolean(imgUrl && !excluded.has(imgUrl) && isCleanPhotoUrl(imgUrl, item.title));
      });

    if (candidates.length === 0) return null;

    candidates.sort(
      (a, b) =>
        scorePortraitFit(b.info.width ?? 1, b.info.height ?? 1) -
        scorePortraitFit(a.info.width ?? 1, a.info.height ?? 1)
    );
    const topPool = candidates.slice(0, Math.min(3, candidates.length));
    const chosen = topPool[hashSeed(seed) % topPool.length];
    const imageUrl = chosen.info.thumburl || chosen.info.url;
    if (!imageUrl) return null;

    const img = await fetchImageBytes(imageUrl, 7500, {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp',
    });
    if (img) return { ...img, source: 'Wikimedia-Photo', originUrl: imageUrl };
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface WikiPage {
  title?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  original?: { source?: string; width?: number; height?: number };
}

async function fetchCuratedWikipediaCategory(
  category: string,
  seed: string,
  excluded: Set<string>
): Promise<CachedImage | null> {
  const titles = CATEGORY_CLEAN_KEYWORDS[category];
  if (!titles || titles.length === 0) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      titles.join('|')
    )}&prop=pageimages&piprop=thumbnail|original&pithumbsize=1600&redirects=1&format=json`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': APP_USER_AGENT },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      query?: { pages?: Record<string, WikiPage> };
    };
    const candidates = Object.values(json.query?.pages ?? {})
      .map((p) => {
        const candidateUrl = p.thumbnail?.source || p.original?.source || '';
        const w = p.thumbnail?.width || p.original?.width || 0;
        const h = p.thumbnail?.height || p.original?.height || 0;
        return { title: p.title || '', url: candidateUrl, w, h };
      })
      .filter((c) => c.url && c.w >= 450 && !excluded.has(c.url) && isCleanPhotoUrl(c.url, c.title));

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => scorePortraitFit(b.w, b.h) - scorePortraitFit(a.w, a.h));
    const chosen = candidates[hashSeed(seed) % candidates.length];
    const img = await fetchImageBytes(chosen.url, 8000, {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp',
    });
    if (img) return { ...img, source: 'Wikipedia-Photo', originUrl: chosen.url };
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromPicsum(
  style: VisualStyleId,
  seed: string
): Promise<CachedImage | null> {
  const cleanSeed = `agentcity-${hashSeed(`${seed}-${style}`)}`;
  const param = style === 'Dark Thriller Noir' ? '?grayscale' : '';
  const url = `https://picsum.photos/seed/${encodeURIComponent(cleanSeed)}/720/1280.jpg${param}`;
  const img = await fetchImageBytes(url, 8000, {
    Accept: 'image/jpeg,image/webp,image/*',
  });
  if (!img) return null;
  return { ...img, source: 'Picsum-Photo', originUrl: url };
}

function buildImageResponse(entry: CachedImage, cacheState: 'HIT' | 'MISS'): NextResponse {
  return new NextResponse(new Uint8Array(entry.buffer), {
    status: 200,
    headers: {
      'Content-Type': entry.contentType,
      'X-Image-Source': entry.source,
      'X-Image-Origin': entry.originUrl.slice(0, 240),
      'X-Image-Cache': cacheState,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const directUrlParam = searchParams.get('directUrl')?.trim();
  const sourceParam = searchParams.get('source')?.trim() || 'Photo';

  if (directUrlParam) {
    const safeUrl = isAllowedProxyUrl(directUrlParam);
    if (!safeUrl) {
      return NextResponse.json({ error: 'Invalid or disallowed image URL' }, { status: 400 });
    }
    const proxyKey = `proxy|${safeUrl.toString()}`;
    const cachedProxy = cacheGet(proxyKey);
    if (cachedProxy) return buildImageResponse(cachedProxy, 'HIT');

    const fetched = await fetchImageBytes(safeUrl.toString(), 9000, {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp',
    });
    if (!fetched) {
      return NextResponse.json({ error: 'Failed to load candidate image' }, { status: 502 });
    }
    const entry: CachedImage = { ...fetched, source: sourceParam, originUrl: safeUrl.toString() };
    cacheSet(proxyKey, entry);
    return buildImageResponse(entry, 'MISS');
  }

  const prompt = searchParams.get('prompt')?.trim() || 'city night light';
  const searchQuery = searchParams.get('searchQuery')?.trim() || '';
  const category = searchParams.get('category')?.trim() || 'Mind-Blowing Science';
  const style = resolveStyle(searchParams.get('style'));
  const seed = searchParams.get('seed')?.trim() || String(Date.now());
  const batchId = searchParams.get('batchId')?.trim() || null;
  const excludeParam = searchParams.get('exclude')?.trim() || '';

  const excluded = new Set<string>(getBatchSet(batchId));
  if (excludeParam) {
    for (const part of excludeParam.split('|')) {
      if (part) excluded.add(part);
    }
  }

  const concreteQuery = extractConcreteQuery(searchQuery, prompt, category);
  const cacheKey = `${style}|${category}|${concreteQuery}|${seed}`;
  const cached = cacheGet(cacheKey);
  if (cached && !excluded.has(cached.originUrl)) {
    markUrlUsed(batchId, cached.originUrl);
    return buildImageResponse(cached, 'HIT');
  }

  // 1. Primary: Pollinations AI (respects 45s 402 cooldown)
  const aiImage = await fetchFromPollinations(prompt, style, seed);
  if (aiImage) {
    cacheSet(cacheKey, aiImage);
    markUrlUsed(batchId, aiImage.originUrl);
    return buildImageResponse(aiImage, 'MISS');
  }

  // 2. Pexels API (when PEXELS_API_KEY is configured)
  const pexelsImage = await fetchFromPexels(concreteQuery, seed, excluded);
  if (pexelsImage) {
    cacheSet(cacheKey, pexelsImage);
    markUrlUsed(batchId, pexelsImage.originUrl);
    return buildImageResponse(pexelsImage, 'MISS');
  }

  // 3. Openverse API (free, zero-key, modern high-res real photography — NO celebrities/posters/bugs!)
  const openverseImage = await fetchFromOpenverse(concreteQuery, category, seed, excluded);
  if (openverseImage) {
    cacheSet(cacheKey, openverseImage);
    markUrlUsed(batchId, openverseImage.originUrl);
    return buildImageResponse(openverseImage, 'MISS');
  }

  // 4. NASA Images API — strictly Space Mysteries ONLY
  if (category === 'Space Mysteries') {
    const nasaImage = await fetchFromNasa(concreteQuery, seed, excluded);
    if (nasaImage) {
      cacheSet(cacheKey, nasaImage);
      markUrlUsed(batchId, nasaImage.originUrl);
      return buildImageResponse(nasaImage, 'MISS');
    }
  }

  // 5. Wikimedia Commons filetype:bitmap (strict >=600px, aggressive banned filter)
  const commonsImage = await fetchFromWikimediaCommons(concreteQuery, seed, excluded);
  if (commonsImage) {
    cacheSet(cacheKey, commonsImage);
    markUrlUsed(batchId, commonsImage.originUrl);
    return buildImageResponse(commonsImage, 'MISS');
  }

  // 6. Strictly curated Wikipedia PageImages (NO free-form opensearch!)
  const wikiImage = await fetchCuratedWikipediaCategory(category, seed, excluded);
  if (wikiImage) {
    cacheSet(cacheKey, wikiImage);
    markUrlUsed(batchId, wikiImage.originUrl);
    return buildImageResponse(wikiImage, 'MISS');
  }

  // 7. Last-resort emergency photographic backup
  const picsumImage = await fetchFromPicsum(style, seed);
  if (picsumImage) {
    cacheSet(cacheKey, picsumImage);
    markUrlUsed(batchId, picsumImage.originUrl);
    return buildImageResponse(picsumImage, 'MISS');
  }

  return NextResponse.json(
    { error: 'Unable to fetch scene image from any source right now' },
    { status: 502 }
  );
}
