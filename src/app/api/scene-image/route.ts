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

const STYLE_PROMPT_MAP: Record<VisualStyleId, string> = {
  'Cinematic Realism':
    'cinematic hyper-realistic vertical 9:16 photography, dramatic volumetric lighting, 35mm lens, shallow depth of field, rich natural color grading, ultra sharp, no text, no watermark',
  '3D Unreal Render':
    'hyper-detailed 3D Unreal Engine 5 render, Octane lighting, subsurface scattering, vertical 9:16 composition, dramatic depth of field, crisp studio reflections, vibrant cinematic contrast, no text, no watermark',
  'Dark Thriller Noir':
    'moody dark thriller neo-noir cinematography, high-contrast chiaroscuro shadows, deep slate blues and warm tungsten rim light, atmospheric mist, vertical 9:16 frame, film grain, no text, no watermark',
  'Sci-Fi Neon':
    'futuristic sci-fi vertical 9:16 photography, electric cyan and magenta neon reflections, wet reflective surfaces, volumetric fog, anamorphic lens flare, hyper-detailed cinematic aesthetic, no text, no watermark',
  'Dramatic Documentary':
    'award-winning National Geographic dramatic documentary photograph, authentic raw textures, golden hour or stormy natural light, vertical 9:16 framing, powerful storytelling composition, no text, no watermark',
};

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

const BANNED_IMAGE_TERMS = [
  '.svg', 'svg', 'map', 'diagram', 'chart', 'graph', 'logo', 'icon', 'flag',
  'coat_of_arms', 'coat of arms', 'seal', 'emblem', 'cartoon', 'vector',
  'schema', 'blueprint', 'infographic', 'table', 'timeline', 'stamp', 'plaque',
  'disambig', 'commons-logo', 'question_book', 'ambox', 'wiki_letter',
  'black_and_white', 'black and white', 'monochrome', 'grayscale', 'greyscale',
  'b&w', 'sepia', 'engraving', 'etching', 'woodcut', 'lithograph',
  'manuscript', 'document', 'newspaper', 'signature', 'screenshot',
  'book_cover', 'frontispiece', 'herbarium', 'text_page', 'scan_of',
];

const CATEGORY_CLEAN_KEYWORDS: Record<string, string[]> = {
  'Psychology Facts': ['Human brain', 'Brain', 'Neuron', 'Psychology', 'Human eye'],
  'Mind-Blowing Science': ['Physics', 'Lightning', 'Crystal', 'Water', 'Chemistry'],
  'Space Mysteries': ['Black hole', 'Milky Way', 'Nebula', 'Galaxy', 'Astronaut'],
  'History Secrets': ['Great Pyramid of Giza', 'Cleopatra', 'Vikings', 'Library of Alexandria', 'Colosseum'],
  'AI and Tech': ['Quantum computing', 'Supercomputer', 'Microprocessor', 'Data center', 'Artificial intelligence'],
  'Stoic Life Rules': ['Marcus Aurelius', 'Seneca the Younger', 'Stoicism', 'Pantheon, Rome', 'Parthenon'],
  'Hidden Human Body Facts': ['Human eye', 'Human heart', 'Skeleton', 'DNA', 'Red blood cell'],
  'Billionaire Habits': ['New York City', 'Manhattan', 'Skyscraper', 'Financial District', 'Clock'],
};

const SPACE_SCIENCE_TERMS = [
  'space', 'black hole', 'planet', 'galaxy', 'nebula', 'star', 'astronaut',
  'cosmos', 'universe', 'moon', 'mars', 'sun', 'orbit', 'nasa', 'earth',
  'telescope', 'rocket', 'comet', 'supernova', 'solar', 'physics', 'quantum',
  'atom', 'particle', 'laser', 'gravity', 'relativity', 'plasma', 'magnetic',
  'radiation', 'energy', 'fusion', 'aurora', 'lightning', 'atmosphere',
];

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  source: string;
}

const MAX_CACHE_SIZE = 40;
const imageCache = new Map<string, CachedImage>();

// Track Pollinations free-tier 45s rate limit so scenes 2-5 skip immediately instead of waiting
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
    if (oldestKey !== undefined) {
      imageCache.delete(oldestKey);
    }
  }
  imageCache.set(key, value);
}

function resolveStyle(rawStyle: string | null): VisualStyleId {
  if (rawStyle && rawStyle in STYLE_PROMPT_MAP) {
    return rawStyle as VisualStyleId;
  }
  return 'Cinematic Realism';
}

function extractKeywordList(prompt: string, category: string): string[] {
  const promptWords = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const uniquePrompt = Array.from(new Set(promptWords));
  if (uniquePrompt.length > 0) return uniquePrompt;

  return category
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function hashSeed(seed: string): number {
  return Math.abs(
    seed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 0)
  );
}

function isCleanPhotoUrl(url: string, title = ''): boolean {
  const lower = `${url} ${title}`.toLowerCase();
  if (BANNED_IMAGE_TERMS.some((term) => lower.includes(term))) {
    return false;
  }
  return true;
}

function scorePortraitFit(width: number, height: number): number {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const ratio = w / h;
  const targetRatio = 9 / 16; // 0.5625
  // Closer to vertical 9:16 gets higher score (max 100)
  const ratioDistance = Math.abs(ratio - targetRatio);
  const orientationScore = Math.max(0, 100 - ratioDistance * 60);
  // Bonus for true portrait & high resolution up to 1600px
  const portraitBonus = h >= w ? 25 : 0;
  const resScore = Math.min(25, (Math.min(1600, Math.max(w, h)) / 1600) * 25);
  return orientationScore + portraitBonus + resScore;
}

function isSpaceOrScienceQuery(prompt: string, category: string): boolean {
  if (category === 'Space Mysteries' || category === 'Mind-Blowing Science') return true;
  const combined = `${prompt} ${category}`.toLowerCase();
  return SPACE_SCIENCE_TERMS.some((t) => combined.includes(t));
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

  // Keep prompt compact so Pollinations renders rapidly
  const compactPrompt = rawPrompt.trim().slice(0, 180);
  const styleHint = style === 'Cinematic Realism' ? 'cinematic photo 9:16 no text' : `${style} 9:16 no text`;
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
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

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
  keywords: string[],
  seed: string
): Promise<CachedImage | null> {
  const apiKey = process.env.PEXELS_API_KEY?.trim();
  if (!apiKey) return null;

  const query = keywords.slice(0, 3).join(' ') || 'dramatic nature';
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(
    query
  )}&orientation=portrait&per_page=10`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Authorization: apiKey,
        'User-Agent': APP_USER_AGENT,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { photos?: PexelsPhoto[] };
    const photos = data.photos ?? [];
    if (photos.length === 0) return null;

    const chosen = photos[hashSeed(seed) % photos.length];
    const imageUrl = chosen.src?.portrait || chosen.src?.large2x || chosen.src?.large;
    if (!imageUrl) return null;

    const img = await fetchImageBytes(imageUrl, 8000, {
      Accept: 'image/jpeg,image/webp,image/*',
    });
    if (!img) return null;
    return { ...img, source: 'Pexels-Photo' };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface NasaSearchItem {
  data?: Array<{ title?: string; media_type?: string }>;
  links?: Array<{ href?: string; rel?: string; render?: string }>;
}

async function fetchFromNasa(
  keywords: string[],
  category: string,
  seed: string
): Promise<CachedImage | null> {
  const attempts = [
    keywords.slice(0, 3).join(' '),
    keywords.slice(0, 2).join(' '),
    category === 'Space Mysteries' ? 'deep space nebula galaxy' : keywords[0] || 'earth space',
  ].filter((q) => q.trim().length > 0);

  for (const query of attempts) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
      const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(
        query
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
        return Boolean(href && isCleanPhotoUrl(href, title));
      });
      if (items.length === 0) continue;

      const chosen = items[hashSeed(seed) % items.length];
      const imageUrl = chosen.links?.find((l) => l.rel === 'preview' || l.render === 'image')?.href;
      if (!imageUrl) continue;

      const img = await fetchImageBytes(imageUrl, 7500, {
        'User-Agent': APP_USER_AGENT,
        Accept: 'image/jpeg,image/png,image/webp',
      });
      if (img) {
        return { ...img, source: 'NASA-Photo' };
      }
    } catch {
      // Try next query tier
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

interface WikiPage {
  title?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  original?: { source?: string; width?: number; height?: number };
}

async function fetchWikipediaPageImagesByTitles(
  titles: string[],
  seed: string
): Promise<CachedImage | null> {
  if (titles.length === 0) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      titles.slice(0, 8).join('|')
    )}&prop=pageimages&piprop=thumbnail|original&pithumbsize=1600&redirects=1&format=json`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': APP_USER_AGENT },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      query?: { pages?: Record<string, WikiPage> };
    };
    const pages = Object.values(json.query?.pages ?? {});
    const candidates = pages
      .map((p) => {
        const candidateUrl = p.thumbnail?.source || p.original?.source;
        const w = p.thumbnail?.width || p.original?.width || 0;
        const h = p.thumbnail?.height || p.original?.height || 0;
        return { title: p.title || '', url: candidateUrl || '', w, h };
      })
      .filter(
        (c) => c.url && c.w >= 450 && isCleanPhotoUrl(c.url, c.title)
      );

    if (candidates.length === 0) return null;

    // Score & pick among top 3 closest-to-9:16 high-res photos
    candidates.sort((a, b) => scorePortraitFit(b.w, b.h) - scorePortraitFit(a.w, a.h));
    const topPool = candidates.slice(0, Math.min(3, candidates.length));
    const chosen = topPool[hashSeed(seed) % topPool.length];
    const img = await fetchImageBytes(chosen.url, 8000, {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp',
    });
    if (!img) return null;
    return { ...img, source: 'Wikipedia-Photo' };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromWikipediaOpenSearch(
  keywords: string[],
  category: string,
  seed: string
): Promise<CachedImage | null> {
  // 3-step smart keyword lookup: 3 words -> 2 words -> 1 word
  const queries = Array.from(
    new Set([
      keywords.slice(0, 3).join(' '),
      keywords.slice(0, 2).join(' '),
      keywords[0] || '',
    ].filter((q) => q.trim().length >= 3))
  );

  for (const q of queries) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
        q
      )}&limit=6&namespace=0&format=json`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': APP_USER_AGENT },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as [string, string[]];
      const titles = Array.isArray(json[1]) ? json[1] : [];
      if (titles.length > 0) {
        const found = await fetchWikipediaPageImagesByTitles(titles, seed);
        if (found) return found;
      }
    } catch {
      // Try next tier
    } finally {
      clearTimeout(timeout);
    }
  }

  // Category curated real article fallback (guaranteed zero CirrusSearch error!)
  const curated = CATEGORY_CLEAN_KEYWORDS[category];
  if (curated && curated.length > 0) {
    const found = await fetchWikipediaPageImagesByTitles(curated, seed);
    if (found) return found;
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
  keywords: string[],
  category: string,
  seed: string
): Promise<CachedImage | null> {
  const catWord = category.split(/\s+/)[0] || 'nature';
  // 3-tier smart search: 3 exact keywords -> 2 core keywords -> 1 keyword + category
  const queries = Array.from(
    new Set([
      keywords.slice(0, 3).join(' '),
      keywords.slice(0, 2).join(' '),
      `${keywords[0] || ''} ${catWord}`.trim(),
    ].filter((q) => q.length >= 3))
  );

  for (const q of queries) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    try {
      const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(
        q
      )}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1600&format=json`;
      const searchRes = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': APP_USER_AGENT },
      });
      if (!searchRes.ok) continue;

      const json = (await searchRes.json()) as {
        error?: { code?: string };
        query?: { pages?: Record<string, WikimediaCommonsPage> };
      };
      // Skip immediately when Wikimedia CirrusSearch is temporarily overloaded
      if (json.error?.code === 'cirrussearch-too-busy-error') {
        return null;
      }

      const candidates = Object.values(json.query?.pages ?? {})
        .map((p) => ({ title: p.title || '', info: p.imageinfo?.[0] }))
        .filter((item): item is { title: string; info: NonNullable<typeof item.info> } => {
          const i = item.info;
          if (!i) return false;
          if (i.mime !== 'image/jpeg' && i.mime !== 'image/png' && i.mime !== 'image/webp') {
            return false;
          }
          if ((i.width ?? 0) < 450) return false;
          const imgUrl = i.thumburl || i.url || '';
          return Boolean(imgUrl && isCleanPhotoUrl(imgUrl, item.title));
        });

      if (candidates.length === 0) continue;

      // Score & pick among top 3 closest-to-9:16 high-res photos
      candidates.sort(
        (a, b) =>
          scorePortraitFit(b.info.width ?? 1, b.info.height ?? 1) -
          scorePortraitFit(a.info.width ?? 1, a.info.height ?? 1)
      );
      const topPool = candidates.slice(0, Math.min(3, candidates.length));
      const chosen = topPool[hashSeed(seed) % topPool.length];
      const imageUrl = chosen.info.thumburl || chosen.info.url;
      if (!imageUrl) continue;

      const img = await fetchImageBytes(imageUrl, 7500, {
        'User-Agent': APP_USER_AGENT,
        Accept: 'image/jpeg,image/png,image/webp',
      });
      if (img) {
        return { ...img, source: 'Wikimedia-Photo' };
      }
    } catch {
      // Try next tier
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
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
  return { ...img, source: 'Picsum-Photo' };
}

function buildImageResponse(entry: CachedImage, cacheState: 'HIT' | 'MISS'): NextResponse {
  return new NextResponse(new Uint8Array(entry.buffer), {
    status: 200,
    headers: {
      'Content-Type': entry.contentType,
      'X-Image-Source': entry.source,
      'X-Image-Cache': cacheState,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

const ALLOWED_PROXY_HOSTS = new Set([
  'images-assets.nasa.gov',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'images.pexels.com',
  'image.pollinations.ai',
  'picsum.photos',
]);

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

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const directUrlParam = searchParams.get('directUrl')?.trim();
  const sourceParam = searchParams.get('source')?.trim() || 'Photo';

  // Fast same-origin proxy mode for exact candidate selection from /api/scene-image-options
  if (directUrlParam) {
    const safeUrl = isAllowedProxyUrl(directUrlParam);
    if (!safeUrl) {
      return NextResponse.json({ error: 'Invalid or disallowed image URL' }, { status: 400 });
    }
    const proxyKey = `proxy|${safeUrl.toString()}`;
    const cachedProxy = cacheGet(proxyKey);
    if (cachedProxy) {
      return buildImageResponse(cachedProxy, 'HIT');
    }
    const fetched = await fetchImageBytes(safeUrl.toString(), 9000, {
      'User-Agent': APP_USER_AGENT,
      Accept: 'image/jpeg,image/png,image/webp',
    });
    if (!fetched) {
      return NextResponse.json({ error: 'Failed to load candidate image' }, { status: 502 });
    }
    const entry: CachedImage = { ...fetched, source: sourceParam };
    cacheSet(proxyKey, entry);
    return buildImageResponse(entry, 'MISS');
  }

  const prompt = searchParams.get('prompt')?.trim() || 'black hole in deep space';
  const category = searchParams.get('category')?.trim() || 'Mind-Blowing Science';
  const style = resolveStyle(searchParams.get('style'));
  const seed = searchParams.get('seed')?.trim() || String(Date.now());

  const cacheKey = `${style}|${category}|${prompt}|${seed}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    return buildImageResponse(cached, 'HIT');
  }

  const keywords = extractKeywordList(prompt, category);

  // 1. Primary: Pollinations AI (auto-skips on 45s free-tier HTTP 402 cooldown)
  const aiImage = await fetchFromPollinations(prompt, style, seed);
  if (aiImage) {
    cacheSet(cacheKey, aiImage);
    return buildImageResponse(aiImage, 'MISS');
  }

  // 2. Pexels API (when PEXELS_API_KEY is configured)
  const pexelsImage = await fetchFromPexels(keywords, seed);
  if (pexelsImage) {
    cacheSet(cacheKey, pexelsImage);
    return buildImageResponse(pexelsImage, 'MISS');
  }

  // 3. NASA Images API for Space & Science topics (real high-res public-domain photography!)
  if (isSpaceOrScienceQuery(prompt, category)) {
    const nasaImage = await fetchFromNasa(keywords, category, seed);
    if (nasaImage) {
      cacheSet(cacheKey, nasaImage);
      return buildImageResponse(nasaImage, 'MISS');
    }
  }

  // 4. Wikipedia OpenSearch + PageImages (3-tier keywords + curated category titles, zero CirrusSearch error!)
  const wikiArticleImage = await fetchFromWikipediaOpenSearch(keywords, category, seed);
  if (wikiArticleImage) {
    cacheSet(cacheKey, wikiArticleImage);
    return buildImageResponse(wikiArticleImage, 'MISS');
  }

  // 5. Wikimedia Commons 3-tier search (JPEG/PNG/WebP >= 450px, skips instantly if CirrusSearch busy)
  const commonsImage = await fetchFromWikimediaCommons(keywords, category, seed);
  if (commonsImage) {
    cacheSet(cacheKey, commonsImage);
    return buildImageResponse(commonsImage, 'MISS');
  }

  // 6. Last-resort emergency photographic backup ONLY if every topic-aware source failed
  const picsumImage = await fetchFromPicsum(style, seed);
  if (picsumImage) {
    cacheSet(cacheKey, picsumImage);
    return buildImageResponse(picsumImage, 'MISS');
  }

  return NextResponse.json(
    { error: 'Unable to fetch scene image from any source right now' },
    { status: 502 }
  );
}
