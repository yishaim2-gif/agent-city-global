import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

export type VisualStyleId =
  | 'Cinematic Realism'
  | '3D Unreal Render'
  | 'Dark Thriller Noir'
  | 'Sci-Fi Neon'
  | 'Dramatic Documentary';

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
  'sharp', 'contrast', 'color', 'grading', 'lens',
]);

const BANNED_WIKI_TERMS = [
  'svg', 'map', 'diagram', 'chart', 'graph', 'logo', 'icon', 'flag',
  'coat of arms', 'coat_of_arms', 'seal', 'emblem', 'illustration',
  'drawing', 'sketch', 'cartoon', 'vector', 'plan', 'schema', 'blueprint',
  'infographic', 'table', 'timeline', 'poster', 'cover', 'manuscript',
  'stamp', 'coin', 'plaque', 'sign',
];

const CATEGORY_FALLBACK_KEYWORDS: Record<string, string> = {
  'Psychology Facts': 'human portrait dramatic light emotion',
  'Mind-Blowing Science': 'laboratory physics experiment light',
  'Space Mysteries': 'galaxy nebula telescope night sky',
  'History Secrets': 'ancient temple ruins architecture',
  'AI and Tech': 'modern technology server room circuit',
  'Stoic Life Rules': 'marble statue classical architecture light',
  'Hidden Human Body Facts': 'human eye biology macro light',
  'Billionaire Habits': 'luxury city skyline night architecture',
};

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  source: string;
}

const MAX_CACHE_SIZE = 40;
const imageCache = new Map<string, CachedImage>();

function cacheGet(key: string): CachedImage | null {
  const entry = imageCache.get(key);
  if (!entry) return null;
  // Refresh LRU position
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

function extractKeywords(prompt: string, category: string): string {
  const words = `${prompt} ${category}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const unique = Array.from(new Set(words)).slice(0, 4);
  return unique.length > 0 ? unique.join(' ') : 'dramatic nature cosmos';
}

function hashSeed(seed: string): number {
  return Math.abs(
    seed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 0)
  );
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
    if (!contentType.startsWith('image/') || contentType.includes('svg')) return null;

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
  seed: string,
  model: 'flux' | 'turbo',
  timeoutMs: number
): Promise<CachedImage | null> {
  const styleSuffix = STYLE_PROMPT_MAP[style];
  const enhancedPrompt = `${rawPrompt}, ${styleSuffix}`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    enhancedPrompt
  )}?width=720&height=1280&nologo=true&model=${model}&seed=${encodeURIComponent(seed)}`;

  const result = await fetchImageBytes(url, timeoutMs, {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
    Accept: 'image/jpeg,image/webp,image/png,image/*;q=0.8',
  });
  if (!result) return null;
  return {
    ...result,
    source: model === 'flux' ? 'AI-Flux' : 'AI-Turbo',
  };
}

interface PexelsPhoto {
  src?: {
    large2x?: string;
    portrait?: string;
    large?: string;
  };
}

async function fetchFromPexels(
  prompt: string,
  category: string,
  seed: string
): Promise<CachedImage | null> {
  const apiKey = process.env.PEXELS_API_KEY?.trim();
  if (!apiKey) return null;

  const query = extractKeywords(prompt, category);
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
        'User-Agent': 'AgentCityGlobal/1.0',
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

interface WikimediaPage {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    width?: number;
    height?: number;
  }>;
}

function isQualityWikiPhoto(page: WikimediaPage): boolean {
  const titleLower = (page.title || '').toLowerCase();
  if (BANNED_WIKI_TERMS.some((term) => titleLower.includes(term))) {
    return false;
  }
  const info = page.imageinfo?.[0];
  if (!info) return false;
  if (info.mime !== 'image/jpeg' && info.mime !== 'image/webp') return false;
  if ((info.width ?? 0) <= 600) return false;
  return Boolean(info.thumburl || info.url);
}

async function fetchFromWikimedia(
  keywords: string,
  seed: string
): Promise<CachedImage | null> {
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=18&gsrsearch=${encodeURIComponent(
    `${keywords} filetype:bitmap`
  )}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1080&format=json&origin=*`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const searchRes = await fetch(apiUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AgentCityGlobal/1.0 (https://github.com/yishaim2-gif/agent-city-global)',
      },
    });
    if (!searchRes.ok) return null;

    const json = (await searchRes.json()) as {
      query?: { pages?: Record<string, WikimediaPage> };
    };
    const pages = Object.values(json.query?.pages ?? {}).filter(isQualityWikiPhoto);
    if (pages.length === 0) return null;

    const chosen = pages[hashSeed(seed) % pages.length];
    const info = chosen.imageinfo?.[0];
    const imageUrl = info?.thumburl || info?.url;
    if (!imageUrl) return null;

    const img = await fetchImageBytes(imageUrl, 8000, {
      'User-Agent': 'AgentCityGlobal/1.0 (https://github.com/yishaim2-gif/agent-city-global)',
      Accept: 'image/jpeg,image/webp,image/*',
    });
    if (!img) return null;
    if (img.contentType !== 'image/jpeg' && img.contentType !== 'image/webp') {
      return null;
    }
    return { ...img, source: 'Wikimedia-Photo' };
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
  const blurParam = style === 'Dark Thriller Noir' ? '?grayscale' : '';
  const url = `https://picsum.photos/seed/${encodeURIComponent(cleanSeed)}/720/1280.jpg${blurParam}`;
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

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get('prompt')?.trim() || 'cinematic glowing earth from space';
  const category = searchParams.get('category')?.trim() || 'Mind-Blowing Science';
  const style = resolveStyle(searchParams.get('style'));
  const seed = searchParams.get('seed')?.trim() || String(Date.now());

  const cacheKey = `${style}|${category}|${prompt}|${seed}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    return buildImageResponse(cached, 'HIT');
  }

  // 1. Pollinations AI — flux model (primary high-quality AI)
  const fluxImage = await fetchFromPollinations(prompt, style, seed, 'flux', 9000);
  if (fluxImage) {
    cacheSet(cacheKey, fluxImage);
    return buildImageResponse(fluxImage, 'MISS');
  }

  // 2. Pollinations AI — turbo model (fast fallback)
  const turboImage = await fetchFromPollinations(prompt, style, seed, 'turbo', 8000);
  if (turboImage) {
    cacheSet(cacheKey, turboImage);
    return buildImageResponse(turboImage, 'MISS');
  }

  // 3. Pexels API (when PEXELS_API_KEY is configured)
  const pexelsImage = await fetchFromPexels(prompt, category, seed);
  if (pexelsImage) {
    cacheSet(cacheKey, pexelsImage);
    return buildImageResponse(pexelsImage, 'MISS');
  }

  // 4. Wikimedia Commons — strictly filtered real JPEG/WebP photos (>600px)
  const promptKeywords = extractKeywords(prompt, category);
  const wikiImage = await fetchFromWikimedia(promptKeywords, seed);
  if (wikiImage) {
    cacheSet(cacheKey, wikiImage);
    return buildImageResponse(wikiImage, 'MISS');
  }

  // 4b. Wikimedia Commons — broader category keywords fallback
  const catKeywords = CATEGORY_FALLBACK_KEYWORDS[category] || 'dramatic landscape nature light';
  const wikiCatImage = await fetchFromWikimedia(catKeywords, seed);
  if (wikiCatImage) {
    cacheSet(cacheKey, wikiCatImage);
    return buildImageResponse(wikiCatImage, 'MISS');
  }

  // 5. Final photographic backup (Picsum 720x1280 seeded real photo)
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
