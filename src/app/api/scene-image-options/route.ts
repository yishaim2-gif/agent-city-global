import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 20;

const APP_USER_AGENT =
  'AgentCityGlobal/1.0 (https://github.com/yishaim2-gif/agent-city-global; web-app)';

export interface SceneImageCandidate {
  id: string;
  url: string;
  source: 'AI-Flux' | 'NASA-Photo' | 'Wikipedia-Photo' | 'Wikimedia-Photo' | 'Picsum-Photo';
  label: string;
}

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
  'archive', 'vintage', 'painting', 'drawing', 'sketch', 'plate_', 'figure_',
  'fig.', 'old_photo', 'historic_photo', '1900', '1910', '1920', '1930', '1940', '1950',
];

const CATEGORY_FALLBACK_TITLES: Record<string, string[]> = {
  'Psychology Facts': ['Human brain', 'Neuron', 'Human eye', 'Cerebral cortex'],
  'Mind-Blowing Science': ['Lightning', 'Physics', 'Crystal', 'Aurora'],
  'Space Mysteries': ['Black hole', 'Milky Way', 'Nebula', 'Galaxy'],
  'History Secrets': ['Great Pyramid of Giza', 'Colosseum', 'Cleopatra', 'Vikings'],
  'AI and Tech': ['Quantum computing', 'Supercomputer', 'Microprocessor', 'Data center'],
  'Stoic Life Rules': ['Marcus Aurelius', 'Pantheon, Rome', 'Parthenon', 'Seneca the Younger'],
  'Hidden Human Body Facts': ['Human eye', 'Human heart', 'DNA', 'Red blood cell'],
  'Billionaire Habits': ['Manhattan', 'New York City', 'Skyscraper', 'Financial District'],
};

function extractKeywords(prompt: string, category: string): string[] {
  const words = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const unique = Array.from(new Set(words));
  if (unique.length > 0) return unique;
  return category
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function isCleanPhoto(url: string, title = ''): boolean {
  const lower = `${url} ${title}`.toLowerCase();
  return !BANNED_IMAGE_TERMS.some((term) => lower.includes(term));
}

function proxyUrl(directUrl: string, source: SceneImageCandidate['source']): string {
  return `/api/scene-image?directUrl=${encodeURIComponent(directUrl)}&source=${encodeURIComponent(
    source
  )}`;
}

interface NasaSearchItem {
  data?: Array<{ title?: string }>;
  links?: Array<{ href?: string; rel?: string; render?: string }>;
}

async function gatherNasaCandidates(
  keywords: string[],
  category: string,
  limit: number
): Promise<SceneImageCandidate[]> {
  const query =
    keywords.slice(0, 2).join(' ') ||
    (category === 'Space Mysteries' ? 'deep space nebula' : 'earth physics light');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(
      `https://images-api.nasa.gov/search?q=${encodeURIComponent(
        query
      )}&media_type=image&page_size=12`,
      { signal: controller.signal, headers: { 'User-Agent': APP_USER_AGENT } }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      collection?: { items?: NasaSearchItem[] };
    };
    const out: SceneImageCandidate[] = [];
    for (const item of json.collection?.items ?? []) {
      if (out.length >= limit) break;
      const href = item.links?.find((l) => l.rel === 'preview' || l.render === 'image')?.href;
      const title = item.data?.[0]?.title || 'NASA Photography';
      if (!href || !href.startsWith('https://images-assets.nasa.gov/') || !isCleanPhoto(href, title)) {
        continue;
      }
      out.push({
        id: `nasa-${out.length}-${title.slice(0, 16).replace(/\W+/g, '')}`,
        url: proxyUrl(href, 'NASA-Photo'),
        source: 'NASA-Photo',
        label: title.slice(0, 42),
      });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

interface WikiPage {
  title?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  original?: { source?: string; width?: number; height?: number };
}

async function gatherWikipediaCandidates(
  keywords: string[],
  category: string,
  limit: number
): Promise<SceneImageCandidate[]> {
  const titles = new Set<string>(CATEGORY_FALLBACK_TITLES[category] ?? []);

  const searchTerms = Array.from(
    new Set([keywords.slice(0, 2).join(' '), keywords[0] || ''].filter((q) => q.length >= 3))
  );

  for (const term of searchTerms) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const r = await fetch(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
          term
        )}&limit=6&namespace=0&format=json`,
        { signal: controller.signal, headers: { 'User-Agent': APP_USER_AGENT } }
      );
      if (!r.ok) continue;
      const json = (await r.json()) as [string, string[]];
      for (const t of json[1] ?? []) {
        titles.add(t);
      }
    } catch {
      // Ignore opensearch timeout
    } finally {
      clearTimeout(timeout);
    }
  }

  const titleList = Array.from(titles).slice(0, 10);
  if (titleList.length === 0) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);
  try {
    const r = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        titleList.join('|')
      )}&prop=pageimages&piprop=thumbnail|original&pithumbsize=1200&redirects=1&format=json`,
      { signal: controller.signal, headers: { 'User-Agent': APP_USER_AGENT } }
    );
    if (!r.ok) return [];
    const json = (await r.json()) as {
      query?: { pages?: Record<string, WikiPage> };
    };
    const pages = Object.values(json.query?.pages ?? {});
    const scored = pages
      .map((p) => {
        const src = p.thumbnail?.source || p.original?.source || '';
        const w = p.thumbnail?.width || p.original?.width || 0;
        const h = p.thumbnail?.height || p.original?.height || 0;
        const ratioDist = Math.abs(w / Math.max(1, h) - 9 / 16);
        return { title: p.title || 'Wikipedia Photo', url: src, w, h, ratioDist };
      })
      .filter((c) => c.url.startsWith('https://') && c.w >= 450 && isCleanPhoto(c.url, c.title));

    scored.sort((a, b) => a.ratioDist - b.ratioDist);

    return scored.slice(0, limit).map((item, idx) => ({
      id: `wiki-${idx}-${item.title.slice(0, 16).replace(/\W+/g, '')}`,
      url: proxyUrl(item.url, 'Wikipedia-Photo'),
      source: 'Wikipedia-Photo' as const,
      label: item.title.slice(0, 42),
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get('prompt')?.trim() || 'cinematic glowing earth from space';
  const category = searchParams.get('category')?.trim() || 'Mind-Blowing Science';
  const style = searchParams.get('style')?.trim() || 'Cinematic Realism';
  const seedBase = searchParams.get('seed')?.trim() || String(Date.now());

  const keywords = extractKeywords(prompt, category);
  const options: SceneImageCandidate[] = [];

  // 1. Primary AI-Flux candidate (served same-origin via /api/scene-image)
  options.push({
    id: `ai-${seedBase}`,
    url: `/api/scene-image?prompt=${encodeURIComponent(prompt)}&category=${encodeURIComponent(
      category
    )}&style=${encodeURIComponent(style)}&seed=${encodeURIComponent(seedBase)}`,
    source: 'AI-Flux',
    label: `AI (${style})`,
  });

  // 2. Gather 3 real photography candidates in parallel (NASA strictly for Space Mysteries only)
  const [nasaList, wikiList] = await Promise.all([
    category === 'Space Mysteries'
      ? gatherNasaCandidates(keywords, category, 2)
      : Promise.resolve([]),
    gatherWikipediaCandidates(keywords, category, 4),
  ]);

  const seenUrls = new Set<string>(options.map((o) => o.url));
  const combinedPhotos = [...nasaList, ...wikiList];
  for (const cand of combinedPhotos) {
    if (options.length >= 4) break;
    if (seenUrls.has(cand.url)) continue;
    seenUrls.add(cand.url);
    options.push(cand);
  }

  // Emergency pad if network returned fewer than 4 candidates
  let padIdx = 1;
  while (options.length < 4) {
    const padSeed = `opt-${seedBase}-${padIdx}`;
    options.push({
      id: padSeed,
      url: proxyUrl(`https://picsum.photos/seed/${encodeURIComponent(padSeed)}/720/1280.jpg`, 'Picsum-Photo'),
      source: 'Picsum-Photo',
      label: `Fallback Photo ${padIdx}`,
    });
    padIdx += 1;
  }

  return NextResponse.json(
    { options: options.slice(0, 4) },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
