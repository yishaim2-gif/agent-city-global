import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'your',
  'about', 'vertical', 'cinematic', 'realistic', 'hyper', 'photography', 'photo',
  'dramatic', 'lighting', 'text', 'watermark', 'ratio', 'aspect', 'style', 'shot',
  'ultra', 'detailed', '4k', '8k', 'hdr', 'depth', 'field', 'close', 'wide',
  'scene', 'image', 'no', 'on', 'in', 'of', 'to', 'a', 'an', 'is', 'are', 'at',
]);

function extractKeywords(prompt: string, category: string): string {
  const words = `${prompt} ${category}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const unique = Array.from(new Set(words)).slice(0, 4);
  return unique.length > 0 ? unique.join(' ') : 'dramatic nature cosmos';
}

async function fetchFromPollinations(
  rawPrompt: string,
  seed: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const enhancedPrompt = `${rawPrompt}, cinematic hyper-realistic vertical 9:16 photography, dramatic lighting, no text, no watermark`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    enhancedPrompt
  )}?width=720&height=1280&nologo=true&model=flux&seed=${encodeURIComponent(seed)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
        Accept: 'image/jpeg,image/png,image/webp,image/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const arr = await res.arrayBuffer();
    if (arr.byteLength < 8000) return null; // Reject tiny error placeholders
    return { buffer: Buffer.from(arr), contentType };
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

async function fetchFromWikimedia(
  prompt: string,
  category: string,
  seed: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const keywords = extractKeywords(prompt, category);
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(
    `${keywords} filetype:bitmap`
  )}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1080&format=json&origin=*`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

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
    const pages = Object.values(json.query?.pages ?? {});
    const candidates = pages
      .map((p) => p.imageinfo?.[0])
      .filter(
        (info): info is NonNullable<typeof info> =>
          Boolean(
            info &&
              (info.thumburl || info.url) &&
              (info.mime === 'image/jpeg' || info.mime === 'image/png' || info.mime === 'image/webp') &&
              (info.width ?? 800) >= 500
          )
      );

    if (candidates.length === 0) return null;

    // Pick deterministically based on seed so Regenerate cycles through different photos
    const seedNum = Math.abs(
      seed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 0)
    );
    const chosen = candidates[seedNum % candidates.length];
    const imageUrl = chosen.thumburl || chosen.url;
    if (!imageUrl) return null;

    const imgRes = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AgentCityGlobal/1.0 (https://github.com/yishaim2-gif/agent-city-global)',
      },
    });
    if (!imgRes.ok) return null;

    const contentType = imgRes.headers.get('content-type') || chosen.mime || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const arr = await imgRes.arrayBuffer();
    if (arr.byteLength < 8000) return null;
    return { buffer: Buffer.from(arr), contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get('prompt')?.trim() || 'cinematic glowing earth from space';
  const category = searchParams.get('category')?.trim() || 'Mind-Blowing Science';
  const seed = searchParams.get('seed')?.trim() || String(Date.now());

  // 1. Primary: Pollinations AI 9:16 cinematic image (12s timeout)
  const aiImage = await fetchFromPollinations(prompt, seed);
  if (aiImage) {
    return new NextResponse(new Uint8Array(aiImage.buffer), {
      status: 200,
      headers: {
        'Content-Type': aiImage.contentType,
        'X-Image-Source': 'pollinations',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 2. Fallback: Real photograph from Wikimedia Commons API
  const wikiImage = await fetchFromWikimedia(prompt, category, seed);
  if (wikiImage) {
    return new NextResponse(new Uint8Array(wikiImage.buffer), {
      status: 200,
      headers: {
        'Content-Type': wikiImage.contentType,
        'X-Image-Source': 'wikimedia',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 3. Secondary Wikimedia broader category fallback
  const catFallback = await fetchFromWikimedia(category, 'science space nature', seed);
  if (catFallback) {
    return new NextResponse(new Uint8Array(catFallback.buffer), {
      status: 200,
      headers: {
        'Content-Type': catFallback.contentType,
        'X-Image-Source': 'wikimedia-category',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  return NextResponse.json(
    { error: 'Unable to fetch scene image right now' },
    { status: 502 }
  );
}
