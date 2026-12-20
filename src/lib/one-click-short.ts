export type ViralCategory =
  | 'Psychology Facts'
  | 'Mind-Blowing Science'
  | 'Space Mysteries'
  | 'History Secrets'
  | 'AI and Tech';

export interface OneClickPreset {
  id: string;
  category: ViralCategory;
  labelHebrew: string;
  topicEnglish: string;
  palette: [string, string, string];
}

export interface ShortScene {
  sceneNumber: number;
  label: string;
  text: string;
  durationSec: number;
  accentHex: string;
  bgStart: string;
  bgEnd: string;
}

export interface TimedWord {
  word: string;
  startSec: number;
  endSec: number;
  sceneNumber: number;
  isPowerWord: boolean;
}

export interface OneClickShortData {
  id: string;
  topic: string;
  category: ViralCategory;
  titleEnglish: string;
  hookEnglish: string;
  ctaEnglish: string;
  youtubeTitle: string;
  youtubeDescription: string;
  youtubeHashtags: string[];
  totalDurationSec: number;
  scenes: ShortScene[];
  words: TimedWord[];
  fullScriptEnglish: string;
  source: 'fallback' | 'gemini';
}

export const VIRAL_CATEGORIES: ViralCategory[] = [
  'Psychology Facts',
  'Mind-Blowing Science',
  'Space Mysteries',
  'History Secrets',
  'AI and Tech',
];

export const ONE_CLICK_PRESETS: OneClickPreset[] = [
  // Psychology Facts (3)
  {
    id: 'psy-spotlight',
    category: 'Psychology Facts',
    labelHebrew: 'אפקט הזרקור הפסיכולוגי',
    topicEnglish: 'Why nobody actually notices your embarrassing mistakes',
    palette: ['#a855f7', '#ec4899', '#1e1b4b'],
  },
  {
    id: 'psy-doorway',
    category: 'Psychology Facts',
    labelHebrew: 'למה שוכחים כשנכנסים לחדר',
    topicEnglish: 'Why your brain deletes your memory when you walk through a doorway',
    palette: ['#c084fc', '#6366f1', '#1e1b4b'],
  },
  {
    id: 'psy-mirage',
    category: 'Psychology Facts',
    labelHebrew: 'טריק ה-3 שניות במוח',
    topicEnglish: 'A 3-second brain trick you cannot unsee',
    palette: ['#e879f9', '#a855f7', '#2e1065'],
  },

  // Mind-Blowing Science (3)
  {
    id: 'sci-mpemba',
    category: 'Mind-Blowing Science',
    labelHebrew: 'מים חמים קופאים מהר יותר',
    topicEnglish: 'Why hot water can freeze faster than cold water',
    palette: ['#06b6d4', '#3b82f6', '#082f49'],
  },
  {
    id: 'sci-glass',
    category: 'Mind-Blowing Science',
    labelHebrew: 'פיזיקה בלתי אפשרית',
    topicEnglish: 'Why water can freeze in mid-air',
    palette: ['#22d3ee', '#0ea5e9', '#0f172a'],
  },
  {
    id: 'sci-bananas',
    category: 'Mind-Blowing Science',
    labelHebrew: 'הקרינה הסודית של בננות',
    topicEnglish: 'Why bananas are naturally radioactive',
    palette: ['#eab308', '#22c55e', '#18181b'],
  },

  // Space Mysteries (3)
  {
    id: 'space-blackhole',
    category: 'Space Mysteries',
    labelHebrew: 'מה קורה בתוך חור שחור',
    topicEnglish: 'What happens if you fall into a black hole',
    palette: ['#f59e0b', '#ef4444', '#18181b'],
  },
  {
    id: 'space-silence',
    category: 'Space Mysteries',
    labelHebrew: 'הכוכב שיורד בו גשם של זכוכית',
    topicEnglish: 'The planet where it rains molten glass sideways',
    palette: ['#fb923c', '#dc2626', '#1c1917'],
  },
  {
    id: 'space-time',
    category: 'Space Mysteries',
    labelHebrew: 'האסטרונאוט שחזר צעיר יותר',
    topicEnglish: 'How astronauts literally time travel into the future',
    palette: ['#38bdf8', '#818cf8', '#020617'],
  },

  // History Secrets (3)
  {
    id: 'hist-cleopatra',
    category: 'History Secrets',
    labelHebrew: 'קליאופטרה קרובה יותר לאייפון',
    topicEnglish: 'Why Cleopatra lived closer to the iPhone than the pyramids',
    palette: ['#fbbf24', '#b45309', '#1c1917'],
  },
  {
    id: 'hist-viking',
    category: 'History Secrets',
    labelHebrew: 'הנשק הסודי של הוויקינגים',
    topicEnglish: 'The impossible Viking sword made with modern-level steel',
    palette: ['#f97316', '#991b1b', '#09090b'],
  },
  {
    id: 'hist-library',
    category: 'History Secrets',
    labelHebrew: 'מה באמת אבד בספריית אלכסנדריה',
    topicEnglish: 'The lost invention hidden inside the Library of Alexandria',
    palette: ['#d97706', '#7c2d12', '#18181b'],
  },

  // AI and Tech (3)
  {
    id: 'ai-sleep',
    category: 'AI and Tech',
    labelHebrew: 'למה AI עדיין נכשל בדבר אחד פשוט',
    topicEnglish: 'The one simple human task AI still cannot master',
    palette: ['#10b981', '#06b6d4', '#042f2e'],
  },
  {
    id: 'ai-memory',
    category: 'AI and Tech',
    labelHebrew: 'איך הטלפון מנחש מה תכתבו',
    topicEnglish: 'How your phone predicts your next thought in milliseconds',
    palette: ['#34d399', '#3b82f6', '#020617'],
  },
  {
    id: 'ai-quantum',
    category: 'AI and Tech',
    labelHebrew: 'מחשב קוונטי ב-15 שניות',
    topicEnglish: 'Why a quantum computer breaks every password on Earth',
    palette: ['#2dd4bf', '#a855f7', '#042f2e'],
  },
];

const POWER_WORDS = new Set([
  'stop',
  'never',
  'secret',
  'impossible',
  'literally',
  'shocking',
  'crazy',
  'brain',
  'physics',
  'time',
  'why',
  'how',
  'wait',
  'watch',
  'follow',
  'comment',
  'now',
  'truth',
  'loop',
  '100%',
  '3',
  '2',
  '1',
]);

export function getRandomPreset(excludeTopic?: string): OneClickPreset {
  const pool = excludeTopic
    ? ONE_CLICK_PRESETS.filter(
        (p) => p.topicEnglish.toLowerCase() !== excludeTopic.trim().toLowerCase()
      )
    : ONE_CLICK_PRESETS;
  const list = pool.length > 0 ? pool : ONE_CLICK_PRESETS;
  return list[Math.floor(Math.random() * list.length)];
}

export function buildTimedWords(scenes: ShortScene[]): TimedWord[] {
  const timed: TimedWord[] = [];
  let cursor = 0;

  for (const scene of scenes) {
    const rawWords = scene.text
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (rawWords.length === 0) {
      cursor += scene.durationSec;
      continue;
    }

    const perWord = scene.durationSec / rawWords.length;
    for (let i = 0; i < rawWords.length; i += 1) {
      const word = rawWords[i];
      const clean = word.toLowerCase().replace(/[^a-z0-9%]/g, '');
      const startSec = cursor + i * perWord;
      const endSec = cursor + (i + 1) * perWord;
      timed.push({
        word,
        startSec,
        endSec,
        sceneNumber: scene.sceneNumber,
        isPowerWord: POWER_WORDS.has(clean) || word.endsWith('!'),
      });
    }
    cursor += scene.durationSec;
  }

  return timed;
}

export function buildSmartFallbackShort(
  topicInput: string,
  categoryOverride?: ViralCategory
): OneClickShortData {
  const cleanTopic = topicInput.trim() || 'Why your brain skips words';
  const preset = ONE_CLICK_PRESETS.find(
    (p) => p.topicEnglish.toLowerCase() === cleanTopic.toLowerCase()
  );
  const category: ViralCategory = categoryOverride ?? preset?.category ?? 'Mind-Blowing Science';

  const c1 = preset?.palette[0] ?? '#22d3ee';
  const c2 = preset?.palette[1] ?? '#a855f7';
  const c3 = preset?.palette[2] ?? '#fbbf24';

  const scenes: ShortScene[] = [
    {
      sceneNumber: 1,
      label: '⚡ HOOK (2s)',
      text: `Stop scrolling — ${cleanTopic} is way crazier than you think.`,
      durationSec: 3.6,
      accentHex: c1,
      bgStart: '#020617',
      bgEnd: '#082f49',
    },
    {
      sceneNumber: 2,
      label: '🔄 PATTERN INTERRUPT',
      text: `Wait — almost everyone misses the hidden detail in the first two seconds.`,
      durationSec: 3.8,
      accentHex: c2,
      bgStart: '#090d16',
      bgEnd: '#2e1065',
    },
    {
      sceneNumber: 3,
      label: '💡 THE TWIST',
      text: `Here is the truth: when the pattern flips, your brain locks onto it instantly.`,
      durationSec: 4.0,
      accentHex: c3,
      bgStart: '#18181b',
      bgEnd: '#451a03',
    },
    {
      sceneNumber: 4,
      label: '🔁 LOOP & CTA',
      text: `Comment your guess below, follow for more, and watch why you should—`,
      durationSec: 3.8,
      accentHex: '#34d399',
      bgStart: '#020617',
      bgEnd: '#064e3b',
    },
  ];

  const totalDurationSec = Number(
    scenes.reduce((sum, s) => sum + s.durationSec, 0).toFixed(1)
  );
  const words = buildTimedWords(scenes);
  const fullScriptEnglish = scenes.map((s) => s.text).join(' ');

  const shortTitle =
    cleanTopic.length > 56 ? `${cleanTopic.slice(0, 53)}...` : cleanTopic;
  const catTag = `#${category.replace(/[^a-zA-Z0-9]/g, '')}`;

  return {
    id: `short-${Date.now()}`,
    topic: cleanTopic,
    category,
    titleEnglish: shortTitle,
    hookEnglish: scenes[0].text,
    ctaEnglish: scenes[3].text,
    youtubeTitle: `${shortTitle} 🤯`,
    youtubeDescription: `${scenes[0].text}\n\nDid you catch the loop at the end? Drop your guess in the comments and subscribe for daily mind-blowing Shorts!`,
    youtubeHashtags: ['#shorts', '#viral', '#facts', catTag, '#didyouknow', '#mindblown'],
    totalDurationSec,
    scenes,
    words,
    fullScriptEnglish,
    source: 'fallback',
  };
}

export async function generateOneClickShort(
  topicInput: string,
  category: ViralCategory,
  geminiApiKey?: string
): Promise<OneClickShortData> {
  const cleanTopic = topicInput.trim() || ONE_CLICK_PRESETS[0].topicEnglish;
  const key = geminiApiKey?.trim() ?? '';

  if (!key) {
    return buildSmartFallbackShort(cleanTopic, category);
  }

  try {
    const res = await fetch('/api/agents', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gemini-api-key': key,
      },
      body: JSON.stringify({
        agent: 'scriptwriter',
        topic: cleanTopic,
        style: 'ויזואלי / לופים ופיזיקה (Visual-First)',
        selectedIdea: {
          id: 1,
          titleEnglish: cleanTopic,
          hookEnglish: `Stop scrolling — ${cleanTopic}`,
          summaryHebrew: cleanTopic,
          loopMechanicEnglish: 'Seamless loopable ending connecting back to the opening hook.',
          viralScore: 92,
        },
      }),
    });

    if (!res.ok) {
      return buildSmartFallbackShort(cleanTopic, category);
    }

    const json = (await res.json()) as {
      data?: {
        scenes?: Array<{ sceneNumber: number; narrationEnglish: string; durationSec: number }>;
      };
    };

    const rawScenes = json.data?.scenes;
    if (!rawScenes || rawScenes.length < 2) {
      return buildSmartFallbackShort(cleanTopic, category);
    }

    const palettes: Array<[string, string, string]> = [
      ['#22d3ee', '#020617', '#082f49'],
      ['#c084fc', '#090d16', '#2e1065'],
      ['#fbbf24', '#18181b', '#451a03'],
      ['#34d399', '#020617', '#064e3b'],
    ];

    const labels = ['⚡ HOOK (2s)', '🔄 PATTERN INTERRUPT', '💡 THE TWIST', '🔁 LOOP & CTA'];

    const scenes: ShortScene[] = rawScenes.slice(0, 4).map((s, idx) => {
      const pal = palettes[idx % palettes.length];
      const text = s.narrationEnglish.trim();
      const wordCount = text.split(/\s+/).length;
      const durationSec = Math.max(2.8, Math.min(5.2, Number((wordCount * 0.42).toFixed(1))));
      return {
        sceneNumber: idx + 1,
        label: labels[idx] ?? `PART ${idx + 1}`,
        text,
        durationSec,
        accentHex: pal[0],
        bgStart: pal[1],
        bgEnd: pal[2],
      };
    });

    const totalDurationSec = Number(
      scenes.reduce((sum, s) => sum + s.durationSec, 0).toFixed(1)
    );
    const words = buildTimedWords(scenes);
    const fullScriptEnglish = scenes.map((s) => s.text).join(' ');
    const catTag = `#${category.replace(/[^a-zA-Z0-9]/g, '')}`;

    return {
      id: `short-${Date.now()}`,
      topic: cleanTopic,
      category,
      titleEnglish: cleanTopic,
      hookEnglish: scenes[0].text,
      ctaEnglish: scenes[scenes.length - 1].text,
      youtubeTitle: `${cleanTopic} 🤯`,
      youtubeDescription: `${scenes[0].text}\n\nWatch until the loop! Comment below and subscribe for more.`,
      youtubeHashtags: ['#shorts', '#viral', '#facts', catTag, '#didyouknow', '#mindblown'],
      totalDurationSec,
      scenes,
      words,
      fullScriptEnglish,
      source: 'gemini',
    };
  } catch {
    return buildSmartFallbackShort(cleanTopic, category);
  }
}
