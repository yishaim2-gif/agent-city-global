export interface OneClickPreset {
  id: string;
  labelHebrew: string;
  topicEnglish: string;
  hookPreview: string;
  palette: [string, string, string];
}

export interface ShortScene {
  sceneNumber: number;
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
  titleEnglish: string;
  hookEnglish: string;
  ctaEnglish: string;
  totalDurationSec: number;
  scenes: ShortScene[];
  words: TimedWord[];
  fullScriptEnglish: string;
  source: 'fallback' | 'gemini';
}

export const ONE_CLICK_PRESETS: OneClickPreset[] = [
  {
    id: 'gravity-loop',
    labelHebrew: 'פיזיקה בלתי אפשרית ולופ חלק',
    topicEnglish: 'Why water can freeze in mid-air',
    hookPreview: 'Stop scrolling — this breaks physics.',
    palette: ['#06b6d4', '#3b82f6', '#0f172a'],
  },
  {
    id: 'brain-trick',
    labelHebrew: 'טריק פסיכולוגי של המוח',
    topicEnglish: 'A 3-second brain trick you cannot unsee',
    hookPreview: 'Your brain is lying to you right now.',
    palette: ['#a855f7', '#ec4899', '#1e1b4b'],
  },
  {
    id: 'space-fact',
    labelHebrew: 'עובדה מטורפת על החלל',
    topicEnglish: 'What happens if you fall into a black hole',
    hookPreview: 'Time literally stops for you here.',
    palette: ['#f59e0b', '#ef4444', '#18181b'],
  },
  {
    id: 'ocean-mystery',
    labelHebrew: 'הסוד של מעמקי האוקיינוס',
    topicEnglish: 'The deepest sound ever recorded in the ocean',
    hookPreview: 'Scientists still cannot explain this sound.',
    palette: ['#10b981', '#06b6d4', '#042f2e'],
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
  '100%',
  '3',
  '2',
  '1',
]);

function buildTimedWords(scenes: ShortScene[]): TimedWord[] {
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

export function buildSmartFallbackShort(topicInput: string): OneClickShortData {
  const cleanTopic = topicInput.trim() || 'Why your brain skips words';
  const preset = ONE_CLICK_PRESETS.find(
    (p) => p.topicEnglish.toLowerCase() === cleanTopic.toLowerCase()
  );

  const c1 = preset?.palette[0] ?? '#22d3ee';
  const c2 = preset?.palette[1] ?? '#a855f7';
  const c3 = preset?.palette[2] ?? '#fbbf24';

  const scenes: ShortScene[] = [
    {
      sceneNumber: 1,
      text: `Wait — stop scrolling! ${cleanTopic} is way crazier than you think.`,
      durationSec: 4.0,
      accentHex: c1,
      bgStart: '#020617',
      bgEnd: '#082f49',
    },
    {
      sceneNumber: 2,
      text: `Most people miss this in the first two seconds, because your brain expects the normal pattern.`,
      durationSec: 4.5,
      accentHex: c2,
      bgStart: '#090d16',
      bgEnd: '#2e1065',
    },
    {
      sceneNumber: 3,
      text: `Watch closely: when the rhythm shifts, everything flips in an instant and creates a loop you cannot unsee.`,
      durationSec: 5.0,
      accentHex: c3,
      bgStart: '#18181b',
      bgEnd: '#451a03',
    },
    {
      sceneNumber: 4,
      text: `Did you catch it on the first watch? Comment your guess below and follow for part two!`,
      durationSec: 4.5,
      accentHex: '#34d399',
      bgStart: '#020617',
      bgEnd: '#064e3b',
    },
  ];

  const totalDurationSec = scenes.reduce((sum, s) => sum + s.durationSec, 0);
  const words = buildTimedWords(scenes);
  const fullScriptEnglish = scenes.map((s) => s.text).join(' ');

  return {
    id: `short-${Date.now()}`,
    topic: cleanTopic,
    titleEnglish: cleanTopic.length > 52 ? `${cleanTopic.slice(0, 49)}...` : cleanTopic,
    hookEnglish: scenes[0].text,
    ctaEnglish: scenes[3].text,
    totalDurationSec,
    scenes,
    words,
    fullScriptEnglish,
    source: 'fallback',
  };
}

export function buildShortFromText(
  topic: string,
  hook: string,
  bodyLines: string[],
  cta: string
): OneClickShortData {
  const palettes: Array<[string, string, string]> = [
    ['#22d3ee', '#020617', '#082f49'],
    ['#c084fc', '#090d16', '#2e1065'],
    ['#fbbf24', '#18181b', '#451a03'],
    ['#34d399', '#020617', '#064e3b'],
  ];

  const allLines = [hook, ...bodyLines, cta].filter((l) => l.trim().length > 0);
  const scenes: ShortScene[] = allLines.map((line, idx) => {
    const wordCount = line.trim().split(/\s+/).length;
    const durationSec = Math.max(3, Math.min(6.5, Number((wordCount * 0.42).toFixed(1))));
    const pal = palettes[idx % palettes.length];
    return {
      sceneNumber: idx + 1,
      text: line.trim(),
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

  return {
    id: `short-${Date.now()}`,
    topic,
    titleEnglish: topic,
    hookEnglish: hook,
    ctaEnglish: cta,
    totalDurationSec,
    scenes,
    words,
    fullScriptEnglish: scenes.map((s) => s.text).join(' '),
    source: 'gemini',
  };
}
