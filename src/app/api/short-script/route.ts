import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 30;

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export interface ShortScriptHookOption {
  id: 'A' | 'B' | 'C';
  text: string;
}

export interface ShortScriptSceneOutput {
  sceneNumber: number;
  label: string;
  text: string;
  visualPrompt: string;
  imageSearchQuery: string;
  durationSec: number;
  iconType: 'lightning' | 'radar' | 'prism' | 'loop';
}

export interface ShortScriptResponse {
  mode: 'ai' | 'local';
  topic: string;
  category: string;
  scenes: ShortScriptSceneOutput[];
  hooks: ShortScriptHookOption[];
  youtube: {
    title: string;
    description: string;
    hashtags: string[];
  };
}

function getCategorySearchQueries(category: string): [string, string, string, string, string] {
  const c = category.toLowerCase();
  if (c.includes('space')) {
    return ['black hole space', 'spiral galaxy nebula', 'astronaut space earth', 'night sky telescope', 'planet horizon orbit'];
  }
  if (c.includes('psychology')) {
    return ['open doorway hallway', 'human eye macro', 'city night crowd', 'dark bedroom window', 'mirror reflection face'];
  }
  if (c.includes('history')) {
    return ['egypt pyramid sunset', 'roman colosseum dusk', 'ancient marble columns', 'historic museum hall', 'desert canyon ruins'];
  }
  if (c.includes('ai') || c.includes('tech')) {
    return ['server room blue', 'microchip circuit macro', 'humanoid robot studio', 'neon coding desk', 'fiber optic light'];
  }
  if (c.includes('stoic')) {
    return ['marble statue dramatic', 'misty mountain peak', 'pantheon dome light', 'calm ocean cliff', 'quiet library lamp'];
  }
  if (c.includes('body')) {
    return ['human eye iris', 'runner sunrise track', 'blue laboratory light', 'clear water splash', 'sunlight hand macro'];
  }
  if (c.includes('billionaire') || c.includes('finance')) {
    return ['manhattan skyline night', 'modern glass office', 'luxury wristwatch macro', 'open notebook coffee', 'jet runway sunset'];
  }
  return ['water splash studio', 'lightning night sky', 'crystal mineral macro', 'laboratory glass beaker', 'aurora borealis sky'];
}

function buildLocalFallback(topic: string, category: string): ShortScriptResponse {
  const cleanTopic = topic.trim() || 'Why your brain skips words';
  const catTag = `#${category.replace(/[^a-zA-Z0-9]/g, '') || 'Facts'}`;
  const searchQueries = getCategorySearchQueries(category);

  const hooks: ShortScriptHookOption[] = [
    {
      id: 'A',
      text: `Stop scrolling — ${cleanTopic} breaks every rule you know.`,
    },
    {
      id: 'B',
      text: `Wait a second — nobody tells you the truth about ${cleanTopic}.`,
    },
    {
      id: 'C',
      text: `You have been lied to about ${cleanTopic}. Watch this.`,
    },
  ];

  const scenes: ShortScriptSceneOutput[] = [
    {
      sceneNumber: 1,
      label: '⚡ HOOK (2.5s)',
      text: hooks[0].text,
      visualPrompt: `dramatic macro opening shot illustrating ${cleanTopic}, intense volumetric light rays, deep contrast atmosphere, hyper-realistic photography, no text`,
      imageSearchQuery: searchQueries[0],
      durationSec: 2.8,
      iconType: 'lightning',
    },
    {
      sceneNumber: 2,
      label: '🔍 FACT 1 · INTERRUPT',
      text: `First, most people miss what happens in the opening second because our senses filter it out automatically.`,
      visualPrompt: `cinematic close-up of ${cleanTopic} in moody ${category} environment, glowing depth of field, ultra detailed particles, no text`,
      imageSearchQuery: searchQueries[1],
      durationSec: 5.8,
      iconType: 'radar',
    },
    {
      sceneNumber: 3,
      label: '🔄 FACT 2 · PATTERN SHIFT',
      text: `Wait — when scientists tested this up close, the exact opposite result showed up almost every single time.`,
      visualPrompt: `dramatic laboratory perspective of ${cleanTopic}, crisp rim lighting, prism reflections, realistic documentary photography, no text`,
      imageSearchQuery: searchQueries[2],
      durationSec: 6.2,
      iconType: 'prism',
    },
    {
      sceneNumber: 4,
      label: '🤯 FACT 3 · THE TWIST',
      text: `And here is the wildest part: this hidden mechanism quietly affects how you experience the world every single day.`,
      visualPrompt: `epic wide cinematic reveal of ${cleanTopic} suspended in atmospheric light, breathtaking scale, sharp focus, photorealistic, no text`,
      imageSearchQuery: searchQueries[3],
      durationSec: 6.5,
      iconType: 'lightning',
    },
    {
      sceneNumber: 5,
      label: '🔁 LOOP & CTA',
      text: `Comment what surprised you most, hit follow, and replay to see why—`,
      visualPrompt: `mesmerizing symmetrical abstract finale echoing ${cleanTopic}, glowing energy halo, dark slate backdrop, minimal cinematic art, no text`,
      imageSearchQuery: searchQueries[4],
      durationSec: 4.4,
      iconType: 'loop',
    },
  ];

  const shortTitle =
    cleanTopic.length > 56 ? `${cleanTopic.slice(0, 53)}...` : cleanTopic;

  return {
    mode: 'local',
    topic: cleanTopic,
    category,
    scenes,
    hooks,
    youtube: {
      title: `${shortTitle} 🤯 #shorts`,
      description: `${hooks[0].text}\n\nDid you catch the seamless loop at the end? Comment your reaction and subscribe for daily high-retention Shorts!`,
      hashtags: ['#shorts', '#viral', '#facts', catTag, '#didyouknow', '#mindblown', '#science'],
    },
  };
}

function parseJsonLoose(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Malformed JSON');
  }
}

export async function POST(req: NextRequest) {
  let body: { topic?: string; category?: string };
  try {
    body = (await req.json()) as { topic?: string; category?: string };
  } catch {
    return NextResponse.json(buildLocalFallback('Why your brain skips words', 'Mind-Blowing Science'));
  }

  const topic = body.topic?.trim() ?? '';
  const category = body.category?.trim() || 'Mind-Blowing Science';

  if (!topic) {
    return NextResponse.json(buildLocalFallback('Why your brain skips words', category));
  }

  const headerKey = req.headers.get('x-gemini-api-key')?.trim() ?? '';
  const envKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  const apiKey = headerKey || envKey;

  if (!apiKey) {
    return NextResponse.json(buildLocalFallback(topic, category));
  }

  const prompt = `You are a viral YouTube Shorts scriptwriter for a global US/UK English audience.
Write an original, ultra-tight, high-retention 5-scene English YouTube Short script about:
TOPIC: "${topic}"
CATEGORY: "${category}"

Requirements:
1. Exactly 5 scenes totaling ~25–35 seconds (fast pacing, 2.6–3.2 words per second):
   - Scene 1: Opening Hook (2.4–3.2s, scroll-stopping, zero fluff)
   - Scene 2: Surprising Fact 1 with a Pattern Interrupt
   - Scene 3: Surprising Fact 2 with a Pattern Interrupt
   - Scene 4: Surprising Fact 3 / big twist payoff
   - Scene 5: Seamless Loop ending (connects naturally back to Scene 1) + brief CTA
   For EVERY scene, include a rich, vivid English "visualPrompt" describing what is visually seen on screen (camera angle, subject, lighting, mood — NO text, NO words, NO watermark).
2. Provide 3 alternative scroll-stopping Hooks (id: "A", "B", "C") for A/B/C testing. Hook "A" MUST match Scene 1's text.
3. Provide a full YouTube Shorts SEO pack:
   - title: Punchy curiosity title (max 70 chars)
   - description: 2–3 tight SEO lines + subtle comment prompt
   - hashtags: 6–8 relevant English hashtags starting with #

Return ONLY valid JSON with this exact schema:
{
  "scenes": [
    { "sceneNumber": 1, "label": "⚡ HOOK (2.5s)", "text": "...", "visualPrompt": "vivid visual scene description, no text", "durationSec": 2.8, "iconType": "lightning" },
    { "sceneNumber": 2, "label": "🔍 FACT 1 · INTERRUPT", "text": "...", "visualPrompt": "vivid visual scene description, no text", "durationSec": 5.5, "iconType": "radar" },
    { "sceneNumber": 3, "label": "🔄 FACT 2 · PATTERN SHIFT", "text": "...", "visualPrompt": "vivid visual scene description, no text", "durationSec": 6.0, "iconType": "prism" },
    { "sceneNumber": 4, "label": "🤯 FACT 3 · THE TWIST", "text": "...", "visualPrompt": "vivid visual scene description, no text", "durationSec": 6.2, "iconType": "lightning" },
    { "sceneNumber": 5, "label": "🔁 LOOP & CTA", "text": "...", "visualPrompt": "vivid visual scene description, no text", "durationSec": 4.5, "iconType": "loop" }
  ],
  "hooks": [
    { "id": "A", "text": "..." },
    { "id": "B", "text": "..." },
    { "id": "C", "text": "..." }
  ],
  "youtube": {
    "title": "...",
    "description": "...",
    "hashtags": ["#shorts", "#viral"]
  }
}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const res = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.85,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return NextResponse.json(buildLocalFallback(topic, category));
    }

    const geminiJson = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = (geminiJson.candidates?.[0]?.content?.parts ?? [])
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!rawText) {
      return NextResponse.json(buildLocalFallback(topic, category));
    }

    const parsed = parseJsonLoose(rawText) as Partial<ShortScriptResponse>;
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length < 3) {
      return NextResponse.json(buildLocalFallback(topic, category));
    }

    const validIcons = new Set(['lightning', 'radar', 'prism', 'loop']);
    const defaultIcons: Array<'lightning' | 'radar' | 'prism' | 'loop'> = [
      'lightning',
      'radar',
      'prism',
      'lightning',
      'loop',
    ];

    const searchQueries = getCategorySearchQueries(category);
    const normalizedScenes: ShortScriptSceneOutput[] = parsed.scenes
      .slice(0, 5)
      .map((s, idx) => {
        const text = typeof s?.text === 'string' ? s.text.trim() : '';
        const wordCount = text.split(/\s+/).filter(Boolean).length;
        const computedDur = Math.max(2.2, Math.min(8.5, Number((wordCount / 2.9).toFixed(1))));
        const dur =
          typeof s?.durationSec === 'number' && s.durationSec >= 1.8 && s.durationSec <= 12
            ? Number(s.durationSec.toFixed(1))
            : computedDur;
        const iconType =
          typeof s?.iconType === 'string' && validIcons.has(s.iconType)
            ? (s.iconType as ShortScriptSceneOutput['iconType'])
            : defaultIcons[idx % defaultIcons.length];
        const visualPrompt =
          typeof s?.visualPrompt === 'string' && s.visualPrompt.trim().length > 6
            ? s.visualPrompt.trim()
            : `cinematic visual illustrating ${topic}, scene ${idx + 1}, dramatic lighting, photorealistic, no text`;
        const imageSearchQuery =
          typeof s?.imageSearchQuery === 'string' && s.imageSearchQuery.trim().length >= 3
            ? s.imageSearchQuery.trim()
            : searchQueries[idx % searchQueries.length];

        return {
          sceneNumber: idx + 1,
          label:
            typeof s?.label === 'string' && s.label.trim()
              ? s.label.trim()
              : `PART ${idx + 1}`,
          text: text || `Key insight number ${idx + 1} about ${topic}.`,
          visualPrompt,
          imageSearchQuery,
          durationSec: dur,
          iconType,
        };
      });

    const fallbackHooks = buildLocalFallback(topic, category).hooks;
    const rawHooks = Array.isArray(parsed.hooks) ? parsed.hooks : [];
    const hookIds: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];
    const normalizedHooks: ShortScriptHookOption[] = hookIds.map((id, idx) => {
      const found = rawHooks.find((h) => h?.id === id) ?? rawHooks[idx];
      const text =
        found && typeof found.text === 'string' && found.text.trim()
          ? found.text.trim()
          : idx === 0
            ? normalizedScenes[0].text
            : fallbackHooks[idx].text;
      return { id, text };
    });

    const normalizedYoutube = {
      title:
        typeof parsed.youtube?.title === 'string' && parsed.youtube.title.trim()
          ? parsed.youtube.title.trim()
          : `${topic} 🤯 #shorts`,
      description:
        typeof parsed.youtube?.description === 'string' && parsed.youtube.description.trim()
          ? parsed.youtube.description.trim()
          : `${normalizedHooks[0].text}\n\nSubscribe for daily mind-blowing Shorts!`,
      hashtags:
        Array.isArray(parsed.youtube?.hashtags) && parsed.youtube.hashtags.length > 0
          ? parsed.youtube.hashtags
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map((t) => (t.startsWith('#') ? t.trim() : `#${t.trim().replace(/\s+/g, '')}`))
          : ['#shorts', '#viral', '#facts', '#didyouknow'],
    };

    const result: ShortScriptResponse = {
      mode: 'ai',
      topic,
      category,
      scenes: normalizedScenes,
      hooks: normalizedHooks,
      youtube: normalizedYoutube,
    };

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(buildLocalFallback(topic, category));
  } finally {
    clearTimeout(timeout);
  }
}
