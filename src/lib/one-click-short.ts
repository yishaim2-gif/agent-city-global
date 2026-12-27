export type ViralCategory =
  | 'Psychology Facts'
  | 'Mind-Blowing Science'
  | 'Space Mysteries'
  | 'History Secrets'
  | 'AI and Tech'
  | 'Stoic Life Rules'
  | 'Hidden Human Body Facts'
  | 'Billionaire Habits';

export type RpmTier = 'high-rpm' | 'high-viral';

export interface OneClickPreset {
  id: string;
  category: ViralCategory;
  labelHebrew: string;
  topicEnglish: string;
  palette: [string, string, string];
  rpmTier?: RpmTier;
}

export function getCategoryRpmTier(
  category: ViralCategory,
  preset?: Pick<OneClickPreset, 'rpmTier'>
): { tier: RpmTier; label: 'High RPM' | 'High Viral' } {
  const tier: RpmTier =
    preset?.rpmTier ??
    (category === 'Billionaire Habits' || category === 'AI and Tech'
      ? 'high-rpm'
      : 'high-viral');
  return {
    tier,
    label: tier === 'high-rpm' ? 'High RPM' : 'High Viral',
  };
}

export type SceneIconType = 'lightning' | 'radar' | 'prism' | 'loop';

export const SCENE_ICON_OPTIONS: Array<{ id: SceneIconType; label: string }> = [
  { id: 'lightning', label: '⚡ ברק (Hook)' },
  { id: 'radar', label: '👁️ רדאר / עין' },
  { id: 'prism', label: '💎 פריזמה (טוויסט)' },
  { id: 'loop', label: '🔁 לופ אינסופי' },
];

export interface ShortScene {
  sceneNumber: number;
  label: string;
  text: string;
  visualPrompt?: string;
  imageSearchQuery?: string;
  durationSec: number;
  accentHex: string;
  bgStart: string;
  bgEnd: string;
  iconType?: SceneIconType;
  focalY?: number;
}

export interface TimedWord {
  word: string;
  startSec: number;
  endSec: number;
  sceneNumber: number;
  isPowerWord: boolean;
}

export interface HookOption {
  id: 'A' | 'B' | 'C';
  text: string;
}

export interface OneClickShortData {
  id: string;
  topic: string;
  category: ViralCategory;
  titleEnglish: string;
  hookEnglish: string;
  ctaEnglish: string;
  hooks?: HookOption[];
  activeHookId?: 'A' | 'B' | 'C';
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
  'Stoic Life Rules',
  'Hidden Human Body Facts',
  'Billionaire Habits',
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

  // Stoic Life Rules (4)
  {
    id: 'stoic-silence',
    category: 'Stoic Life Rules',
    labelHebrew: 'הכוח הסטואי של שתיקה',
    topicEnglish: '3 Stoic rules for staying dangerously calm when provoked',
    palette: ['#94a3b8', '#f59e0b', '#0f172a'],
  },
  {
    id: 'stoic-control',
    category: 'Stoic Life Rules',
    labelHebrew: 'חוק השליטה של מרקוס אורליוס',
    topicEnglish: 'Marcus Aurelius rule that stops overthinking in 10 seconds',
    palette: ['#fbbf24', '#64748b', '#020617'],
  },
  {
    id: 'stoic-respect',
    category: 'Stoic Life Rules',
    labelHebrew: 'לעולם אל תספר את 3 הדברים האלה',
    topicEnglish: 'Never reveal these 3 things about yourself to anyone',
    palette: ['#cbd5e1', '#f97316', '#09090b'],
  },
  {
    id: 'stoic-mornings',
    category: 'Stoic Life Rules',
    labelHebrew: 'הרגל הבוקר של סנקה',
    topicEnglish: 'The ancient Stoic morning habit that builds unstoppable focus',
    palette: ['#e2e8f0', '#eab308', '#18181b'],
  },

  // Hidden Human Body Facts (3)
  {
    id: 'body-stomach',
    category: 'Hidden Human Body Facts',
    labelHebrew: 'חומצת הקיבה ממיסה מתכת',
    topicEnglish: 'Your stomach acid is strong enough to dissolve razor blades',
    palette: ['#f43f5e', '#fb923c', '#1c1917'],
  },
  {
    id: 'body-nose',
    category: 'Hidden Human Body Facts',
    labelHebrew: 'המוח מסתיר את האף שלך',
    topicEnglish: 'Your brain is constantly erasing your own nose from view',
    palette: ['#fb7185', '#38bdf8', '#0f172a'],
  },
  {
    id: 'body-bones',
    category: 'Hidden Human Body Facts',
    labelHebrew: 'העצמות שלך חזקות מפלדה',
    topicEnglish: 'Why human bone is 5 times stronger than solid steel',
    palette: ['#e11d48', '#a855f7', '#020617'],
  },

  // Billionaire Habits (3)
  {
    id: 'bill-hour',
    category: 'Billionaire Habits',
    labelHebrew: 'כלל 5 השעות של מיליארדרים',
    topicEnglish: 'The 5-hour rule every self-made billionaire secretly uses',
    palette: ['#facc15', '#10b981', '#020617'],
  },
  {
    id: 'bill-sleep',
    category: 'Billionaire Habits',
    labelHebrew: 'מה עושים לפני השינה',
    topicEnglish: 'Why billionaires plan tomorrow before going to sleep',
    palette: ['#fbbf24', '#06b6d4', '#09090b'],
  },
  {
    id: 'bill-decision',
    category: 'Billionaire Habits',
    labelHebrew: 'חוק קבלת ההחלטות של ג׳ף בזוס',
    topicEnglish: 'The 2-minute decision trick that makes billionaires faster',
    palette: ['#eab308', '#34d399', '#042f2e'],
  },
  {
    id: 'psy-silence-pause',
    category: 'Psychology Facts',
    labelHebrew: 'טריק השתיקה של 3 שניות',
    topicEnglish: 'The 3-second silence trick that makes anyone reveal the truth',
    palette: ['#a855f7', '#06b6d4', '#020617'],
  },
  {
    id: 'sci-octopus',
    category: 'Mind-Blowing Science',
    labelHebrew: 'לתמנונים יש 9 מוחות נפרדים',
    topicEnglish: 'Why octopuses basically have nine separate brains',
    palette: ['#06b6d4', '#6366f1', '#020617'],
  },
  {
    id: 'space-diamond-rain',
    category: 'Space Mysteries',
    labelHebrew: 'כוכבי לכת שיורד בהם גשם יהלומים',
    topicEnglish: 'The planets where it literally rains solid diamonds',
    palette: ['#38bdf8', '#c084fc', '#020617'],
  },
  {
    id: 'body-heart-signal',
    category: 'Hidden Human Body Facts',
    labelHebrew: 'הלב שולח יותר אותות למוח',
    topicEnglish: 'Why your heart sends more signals to your brain than it receives',
    palette: ['#f43f5e', '#fbbf24', '#09090b'],
  },
  {
    id: 'bill-morning-phone',
    category: 'Billionaire Habits',
    labelHebrew: 'חוק 60 הדקות בלי טלפון בבוקר',
    topicEnglish: 'Why top CEOs refuse to check their phone for 60 minutes',
    palette: ['#fbbf24', '#10b981', '#020617'],
  },
  {
    id: 'fin-credit-trap',
    category: 'Billionaire Habits',
    labelHebrew: 'מלכודת כרטיס האשראי הסמויה',
    topicEnglish: 'The hidden credit card rule that quietly keeps people broke',
    palette: ['#10b981', '#fbbf24', '#020617'],
    rpmTier: 'high-rpm',
  },
  {
    id: 'fin-24h-money',
    category: 'Billionaire Habits',
    labelHebrew: 'חוק 24 השעות לחיסכון חכם',
    topicEnglish: 'The 24-hour smart money habit that doubles your savings fast',
    palette: ['#34d399', '#facc15', '#042f2e'],
    rpmTier: 'high-rpm',
  },
  {
    id: 'ai-prompt-rule',
    category: 'AI and Tech',
    labelHebrew: 'טריק ה-AI שחוסך 10 שעות בשבוע',
    topicEnglish: 'The 3-word AI prompt trick that saves 10 hours every week',
    palette: ['#06b6d4', '#10b981', '#020617'],
    rpmTier: 'high-rpm',
  },
  {
    id: 'ai-second-brain',
    category: 'AI and Tech',
    labelHebrew: 'להפוך AI לצוות פרודוקטיביות 24/7',
    topicEnglish: 'How top builders turn AI tools into a 24/7 productivity team',
    palette: ['#38bdf8', '#a855f7', '#020617'],
    rpmTier: 'high-rpm',
  },
  {
    id: 'focus-90min-rule',
    category: 'Psychology Facts',
    labelHebrew: 'כלל 90 הדקות של מדע הריכוז',
    topicEnglish: 'The 90-minute focus science rule that triples deep work output',
    palette: ['#f59e0b', '#06b6d4', '#020617'],
    rpmTier: 'high-rpm',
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

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean || clean.length <= 3) return 1;
  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function computeSpeechWordWeight(rawWord: string): number {
  const clean = rawWord.replace(/[^a-zA-Z0-9%]/g, '');
  const syllables = estimateSyllables(clean);
  const lengthBonus = Math.min(2.2, clean.length * 0.14);
  let weight = 0.65 + syllables * 0.55 + lengthBonus;
  if (/(\.\.\.|…|[.?!]["'”’)]*)$/.test(rawWord)) {
    weight += 1.6;
  } else if (/[,;:—–]["'”’)]*$/.test(rawWord)) {
    weight += 0.85;
  }
  return Math.max(0.5, weight);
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

    const weights = rawWords.map((w) => computeSpeechWordWeight(w));
    const totalWeight = weights.reduce((acc, v) => acc + v, 0) || 1;
    let wordCursor = cursor;

    for (let i = 0; i < rawWords.length; i += 1) {
      const word = rawWords[i];
      const clean = word.toLowerCase().replace(/[^a-z0-9%]/g, '');
      const wordDur = (weights[i] / totalWeight) * scene.durationSec;
      const startSec = wordCursor;
      const endSec = wordCursor + wordDur;
      timed.push({
        word,
        startSec,
        endSec,
        sceneNumber: scene.sceneNumber,
        isPowerWord: POWER_WORDS.has(clean) || word.endsWith('!'),
      });
      wordCursor = endSec;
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

  const hooks: HookOption[] = [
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

  const isSpotlight = preset?.id === 'psy-spotlight';
  const categoryPrompts: Record<ViralCategory, [string, string, string, string, string]> = {
    'Psychology Facts': isSpotlight
      ? [
          'young person walking through crowded city street neon evening color photo',
          'close up human eye reflection warm golden light modern portrait photo',
          'busy coffee shop people focused on smartphones color photography',
          'confident smiling person standing on rooftop sunset modern city photo',
          'dramatic human brain glowing colorful neural light modern photography',
        ]
      : [
          'close up human eye colorful bokeh light modern portrait photography',
          'dramatic human brain colorful neural network light photography',
          'thoughtful person by window rain evening city color photo',
          'modern psychology therapy calm room warm sunlight photography',
          'colorful abstract light prism reflection dark studio photography',
        ],
    'Mind-Blowing Science': [
      'water splash frozen motion colorful studio lighting photography',
      'bright electric lightning bolt purple night sky color photo',
      'glowing crystal mineral macro colorful light photography',
      'modern science laboratory colorful glass beakers neon light',
      'aurora borealis vivid green purple night sky photography',
    ],
    'Space Mysteries': [
      'deep space black hole accretion disk orange glow photography',
      'vivid colorful spiral galaxy nebula stars space photography',
      'astronaut floating above blue planet earth sunlit space photo',
      'huge observatory telescope under starry milky way night sky',
      'glowing planet horizon sunrise over curved earth atmosphere',
    ],
    'History Secrets': [
      'great pyramid of giza golden sunset desert color photography',
      'ancient roman colosseum dramatic dusk warm lights photography',
      'historic marble temple columns sunlight blue sky photography',
      'ancient golden artifact museum display dramatic spotlight photo',
      'dramatic canyon ruins sunrise aerial color photography',
    ],
    'AI and Tech': [
      'modern server room glowing blue cyan neon corridor photography',
      'futuristic microchip processor macro golden circuit light photo',
      'sleek humanoid robot close up dramatic blue studio lighting',
      'developer coding glowing dark monitor neon desk setup photo',
      'fiber optic cables vivid glowing blue magenta light macro photo',
    ],
    'Stoic Life Rules': [
      'classical white marble statue dramatic golden side light photo',
      'lone hiker standing on misty mountain peak sunrise color photo',
      'ancient stone pantheon dome sunlight beam color photography',
      'calm ocean waves cliffs golden hour serene landscape photo',
      'quiet library warm amber lamps leather books modern photo',
    ],
    'Hidden Human Body Facts': [
      'macro human iris eye vivid blue amber detail color photo',
      'athletic runner silhouette sunrise stadium warm color photo',
      'glowing red blood cells medical macro vibrant color photo',
      'dna double helix glowing blue studio science photography',
      'close up human hand holding glowing prism light color photo',
    ],
    'Billionaire Habits': [
      'manhattan skyline skyscrapers glowing blue hour night photo',
      'luxury modern minimalist office overlooking city sunrise photo',
      'classic mechanical wristwatch macro warm golden light photo',
      'open notebook coffee cup morning sunlight clean desk photo',
      'private jet runway dramatic sunset golden sky photography',
    ],
  };

  const visualPrompts = categoryPrompts[category] ?? categoryPrompts['Mind-Blowing Science'];

  const presetSearchQueries: Record<string, [string, string, string, string, string]> = {
    'psy-spotlight': ['city night crowd', 'human eye macro', 'coffee shop people', 'rooftop sunset city', 'neon tunnel portrait'],
    'psy-doorway': ['open doorway hallway', 'dark bedroom window', 'modern hallway light', 'human eye macro', 'blurred city street'],
    'psy-mirage': ['human eye macro', 'mirror reflection face', 'optical glass prism', 'neon street rain', 'dark studio light'],
    'sci-mpemba': ['boiling water steam', 'frozen ice cube', 'snow splash macro', 'glass water cold', 'winter frost window'],
    'sci-glass': ['water splash studio', 'frozen soap bubble', 'icicles blue sky', 'clear water drop', 'crystal frost macro'],
    'sci-bananas': ['yellow banana macro', 'laboratory glass beaker', 'green leaf dew', 'solar energy beam', 'modern kitchen table'],
    'space-blackhole': ['black hole space', 'spiral galaxy stars', 'deep space nebula', 'night sky telescope', 'planet earth orbit'],
    'space-silence': ['blue planet space', 'deep space nebula', 'lightning storm clouds', 'glowing glass macro', 'starry milky way'],
    'space-time': ['astronaut space earth', 'milky way stars', 'rocket launch night', 'planet horizon glow', 'night sky observatory'],
    'hist-cleopatra': ['egypt pyramid sunset', 'nile river desert', 'ancient temple stone', 'golden artifact museum', 'desert dunes twilight'],
    'hist-viking': ['medieval steel sword', 'nordic fjord mountain', 'blacksmith forge fire', 'viking ship sea', 'ancient stone fortress'],
    'hist-library': ['historic library books', 'ancient marble columns', 'sunbeam stone hall', 'old scroll parchment', 'mediterranean sea coast'],
    'ai-sleep': ['human hand coffee', 'server room blue', 'humanoid robot studio', 'neon desk monitor', 'fiber optic cables'],
    'ai-memory': ['smartphone hand night', 'microchip circuit macro', 'server corridor blue', 'city traffic lights', 'glowing keyboard desk'],
    'ai-quantum': ['quantum computer gold', 'blue laser optics', 'server rack lights', 'microchip silicon wafer', 'digital matrix screen'],
    'stoic-silence': ['marble statue dramatic', 'misty mountain peak', 'calm ocean cliff', 'stone temple sunlight', 'quiet library lamp'],
    'stoic-control': ['ancient stone statue', 'lone hiker summit', 'golden sunrise forest', 'ocean waves rocks', 'pantheon dome light'],
    'stoic-respect': ['silhouette sunset ridge', 'classical marble column', 'dark rainy window', 'quiet desert road', 'candle flame dark'],
    'stoic-mornings': ['morning coffee desk', 'sunrise mountain mist', 'open notebook sunlight', 'minimalist clean room', 'running trail morning'],
    'body-stomach': ['science laboratory beaker', 'glass liquid macro', 'medical blue light', 'runner sunset track', 'water drop splash'],
    'body-nose': ['human eye iris', 'person sunglasses street', 'mirror portrait light', 'sunlight window face', 'city crosswalk crowd'],
    'body-bones': ['runner track sunrise', 'athlete jumping stadium', 'mountain climber ridge', 'steel bridge architecture', 'gym weights dramatic'],
    'bill-hour': ['open notebook coffee', 'modern desk sunrise', 'manhattan skyline night', 'library wooden shelves', 'luxury wristwatch macro'],
    'bill-sleep': ['city skyline dusk', 'bedroom window night', 'minimalist desk lamp', 'mechanical watch macro', 'notebook pen dark'],
    'bill-decision': ['manhattan skyscrapers sunset', 'modern office glass', 'hourglass sand desk', 'chess board macro', 'private jet runway'],
    'psy-silence-pause': ['coffee shop conversation', 'human eye macro', 'modern glass office', 'city night rain', 'hourglass sand desk'],
    'sci-octopus': ['octopus underwater blue', 'coral reef ocean', 'deep sea jellyfish', 'blue ocean waves', 'glowing sea water'],
    'space-diamond-rain': ['blue planet space', 'diamond crystal macro', 'lightning storm clouds', 'spiral galaxy nebula', 'night sky telescope'],
    'body-heart-signal': ['runner track sunrise', 'red neon pulse', 'human hand wrist', 'modern medical lab', 'blue ocean sunrise'],
    'bill-morning-phone': ['smartphone desk morning', 'coffee cup sunlight', 'open notebook pen', 'manhattan skyline sunrise', 'luxury wristwatch macro'],
    'fin-credit-trap': ['credit card macro', 'modern desk laptop', 'glowing smartphone screen', 'manhattan skyline night', 'wall clock closeup'],
    'fin-24h-money': ['credit card macro', 'open notebook coffee', 'luxury wristwatch macro', 'modern glass office', 'city skyline dusk'],
    'ai-prompt-rule': ['modern desk laptop', 'glowing smartphone screen', 'neon coding desk', 'server room blue', 'wall clock closeup'],
    'ai-second-brain': ['modern desk laptop', 'microchip circuit macro', 'glowing smartphone screen', 'minimalist desk lamp', 'fiber optic light'],
    'focus-90min-rule': ['library study desk', 'wall clock closeup', 'modern desk laptop', 'coffee cup sunlight', 'quiet library lamp'],
  };

  const categorySearchQueries: Record<ViralCategory, [string, string, string, string, string]> = {
    'Psychology Facts': ['open doorway hallway', 'human eye macro', 'city night crowd', 'dark bedroom window', 'mirror reflection face'],
    'Mind-Blowing Science': ['water splash studio', 'lightning night sky', 'crystal mineral macro', 'laboratory glass beaker', 'aurora borealis sky'],
    'Space Mysteries': ['black hole space', 'spiral galaxy nebula', 'astronaut space earth', 'night sky telescope', 'planet horizon orbit'],
    'History Secrets': ['egypt pyramid sunset', 'roman colosseum dusk', 'ancient marble columns', 'historic museum hall', 'desert canyon ruins'],
    'AI and Tech': ['server room blue', 'microchip circuit macro', 'humanoid robot studio', 'neon coding desk', 'fiber optic light'],
    'Stoic Life Rules': ['marble statue dramatic', 'misty mountain peak', 'pantheon dome light', 'calm ocean cliff', 'quiet library lamp'],
    'Hidden Human Body Facts': ['human eye iris', 'runner sunrise track', 'blue laboratory light', 'clear water splash', 'sunlight hand macro'],
    'Billionaire Habits': ['manhattan skyline night', 'modern glass office', 'luxury wristwatch macro', 'open notebook coffee', 'jet runway sunset'],
  };

  const searchQueries =
    (preset?.id ? presetSearchQueries[preset.id] : undefined) ??
    categorySearchQueries[category] ??
    categorySearchQueries['Mind-Blowing Science'];

  const scenes: ShortScene[] = [
    {
      sceneNumber: 1,
      label: '⚡ HOOK (2.5s)',
      text: hooks[0].text,
      visualPrompt: visualPrompts[0],
      imageSearchQuery: searchQueries[0],
      durationSec: 2.8,
      accentHex: c1,
      bgStart: '#020617',
      bgEnd: '#082f49',
      iconType: 'lightning',
    },
    {
      sceneNumber: 2,
      label: '🔍 FACT 1 · INTERRUPT',
      text: `First, most people miss what happens in the opening second because our senses filter it out automatically.`,
      visualPrompt: visualPrompts[1],
      imageSearchQuery: searchQueries[1],
      durationSec: 5.8,
      accentHex: c2,
      bgStart: '#090d16',
      bgEnd: '#2e1065',
      iconType: 'radar',
    },
    {
      sceneNumber: 3,
      label: '🔄 FACT 2 · PATTERN SHIFT',
      text: `Wait — when scientists tested this up close, the exact opposite result showed up almost every single time.`,
      visualPrompt: visualPrompts[2],
      imageSearchQuery: searchQueries[2],
      durationSec: 6.2,
      accentHex: c3,
      bgStart: '#18181b',
      bgEnd: '#451a03',
      iconType: 'prism',
    },
    {
      sceneNumber: 4,
      label: '🤯 FACT 3 · THE TWIST',
      text: `And here is the wildest part: this hidden mechanism quietly affects how you experience the world every single day.`,
      visualPrompt: visualPrompts[3],
      imageSearchQuery: searchQueries[3],
      durationSec: 6.5,
      accentHex: c1,
      bgStart: '#020617',
      bgEnd: '#0c4a6e',
      iconType: 'lightning',
    },
    {
      sceneNumber: 5,
      label: '🔁 LOOP & CTA',
      text: `Comment what surprised you most, hit follow, and replay to see why—`,
      visualPrompt: visualPrompts[4],
      imageSearchQuery: searchQueries[4],
      durationSec: 4.4,
      accentHex: '#34d399',
      bgStart: '#020617',
      bgEnd: '#064e3b',
      iconType: 'loop',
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
    hookEnglish: hooks[0].text,
    ctaEnglish: scenes[scenes.length - 1].text,
    hooks,
    activeHookId: 'A',
    youtubeTitle: `${shortTitle} 🤯 #shorts`,
    youtubeDescription: `${hooks[0].text}\n\nDid you catch the loop at the end? Drop your guess in the comments and subscribe for daily mind-blowing Shorts!`,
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

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (key) {
      headers['x-gemini-api-key'] = key;
    }

    const res = await fetch('/api/short-script', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        topic: cleanTopic,
        category,
      }),
    });

    if (!res.ok) {
      return buildSmartFallbackShort(cleanTopic, category);
    }

    const json = (await res.json()) as {
      mode?: 'ai' | 'local';
      topic?: string;
      category?: string;
      scenes?: Array<{
        sceneNumber: number;
        label: string;
        text: string;
        visualPrompt?: string;
        durationSec: number;
        iconType?: SceneIconType;
      }>;
      hooks?: HookOption[];
      youtube?: {
        title: string;
        description: string;
        hashtags: string[];
      };
    };

    const rawScenes = json.scenes;
    if (!rawScenes || rawScenes.length < 3) {
      return buildSmartFallbackShort(cleanTopic, category);
    }

    const palettes: Array<[string, string, string]> = [
      ['#22d3ee', '#020617', '#082f49'],
      ['#c084fc', '#090d16', '#2e1065'],
      ['#fbbf24', '#18181b', '#451a03'],
      ['#38bdf8', '#020617', '#0c4a6e'],
      ['#34d399', '#020617', '#064e3b'],
    ];

    const scenes: ShortScene[] = rawScenes.slice(0, 5).map((s, idx) => {
      const pal = palettes[idx % palettes.length];
      return {
        sceneNumber: idx + 1,
        label: s.label || `PART ${idx + 1}`,
        text: s.text.trim(),
        visualPrompt:
          s.visualPrompt?.trim() ||
          `cinematic visual illustrating ${cleanTopic}, scene ${idx + 1}, dramatic lighting, photorealistic, no text`,
        durationSec: Math.max(1.8, Math.min(12, Number(s.durationSec) || 4.5)),
        accentHex: pal[0],
        bgStart: pal[1],
        bgEnd: pal[2],
        iconType: s.iconType,
      };
    });

    const totalDurationSec = Number(
      scenes.reduce((sum, s) => sum + s.durationSec, 0).toFixed(1)
    );
    const words = buildTimedWords(scenes);
    const fullScriptEnglish = scenes.map((s) => s.text).join(' ');
    const catTag = `#${category.replace(/[^a-zA-Z0-9]/g, '')}`;
    const hooks: HookOption[] =
      Array.isArray(json.hooks) && json.hooks.length >= 3
        ? json.hooks.slice(0, 3)
        : [
            { id: 'A', text: scenes[0].text },
            { id: 'B', text: `Wait a second — nobody tells you the truth about ${cleanTopic}.` },
            { id: 'C', text: `You have been lied to about ${cleanTopic}. Watch this.` },
          ];

    return {
      id: `short-${Date.now()}`,
      topic: cleanTopic,
      category,
      titleEnglish: cleanTopic,
      hookEnglish: hooks[0].text,
      ctaEnglish: scenes[scenes.length - 1].text,
      hooks,
      activeHookId: 'A',
      youtubeTitle: json.youtube?.title || `${cleanTopic} 🤯 #shorts`,
      youtubeDescription:
        json.youtube?.description ||
        `${scenes[0].text}\n\nWatch until the loop! Comment below and subscribe for more.`,
      youtubeHashtags:
        json.youtube?.hashtags && json.youtube.hashtags.length > 0
          ? json.youtube.hashtags
          : ['#shorts', '#viral', '#facts', catTag, '#didyouknow', '#mindblown'],
      totalDurationSec,
      scenes,
      words,
      fullScriptEnglish,
      source: json.mode === 'ai' ? 'gemini' : 'fallback',
    };
  } catch {
    return buildSmartFallbackShort(cleanTopic, category);
  }
}

export interface RetentionAnalysis {
  totalScore: number;
  grade: 'מצוין ל-Shorts' | 'חזק מאוד' | 'טוב — ניתן לשדרג' | 'זקוק לחיזוק';
  hookScore: number;
  paceScore: number;
  durationScore: number;
  loopScore: number;
  wordsPerSec: number;
  totalWords: number;
  effectiveDurationSec: number;
  tipsHebrew: string[];
}

export function recalculateShortData(
  short: OneClickShortData,
  updatedScenes: ShortScene[]
): OneClickShortData {
  const normalizedScenes = updatedScenes.map((s, idx) => ({
    ...s,
    sceneNumber: idx + 1,
    durationSec: Math.max(1.5, Math.min(20, Number(s.durationSec) || 3.5)),
  }));
  const totalDurationSec = Number(
    normalizedScenes.reduce((sum, s) => sum + s.durationSec, 0).toFixed(1)
  );
  const words = buildTimedWords(normalizedScenes);
  const fullScriptEnglish = normalizedScenes.map((s) => s.text.trim()).join(' ');
  return {
    ...short,
    scenes: normalizedScenes,
    totalDurationSec,
    words,
    fullScriptEnglish,
    hookEnglish: normalizedScenes[0]?.text ?? short.hookEnglish,
    ctaEnglish:
      normalizedScenes[normalizedScenes.length - 1]?.text ?? short.ctaEnglish,
  };
}

export function analyzeRetentionScore(
  short: OneClickShortData,
  speed = 1.0
): RetentionAnalysis {
  const effectiveDurationSec = Number(
    Math.max(0.5, short.totalDurationSec / Math.max(0.5, speed)).toFixed(1)
  );
  const allWords = short.fullScriptEnglish
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const totalWords = allWords.length;
  const wordsPerSec = Number((totalWords / effectiveDurationSec).toFixed(2));

  // 1. Hook strength (0–30)
  const hookText = (short.scenes[0]?.text ?? short.hookEnglish).trim();
  const hookLower = hookText.toLowerCase();
  const hookWords = hookText.split(/\s+/).filter(Boolean).length;
  const hookTriggers = [
    'stop',
    'wait',
    'never',
    'secret',
    'why',
    'how',
    'watch',
    'truth',
    'impossible',
    'crazy',
    'nobody',
    'brain',
    'mistake',
    'shocking',
  ];
  const matchedTriggers = hookTriggers.filter((t) => hookLower.includes(t)).length;
  let hookScore = 10 + Math.min(12, matchedTriggers * 5);
  if (hookText.includes('—') || hookText.includes('!') || hookText.includes('?')) {
    hookScore += 4;
  }
  if (hookWords >= 6 && hookWords <= 16) hookScore += 4;
  hookScore = Math.min(30, hookScore);

  // 2. Pace — words per second (target 2.6–3.2 WPS) (0–25)
  let paceScore = 25;
  if (wordsPerSec < 2.6) {
    const gap = 2.6 - wordsPerSec;
    paceScore = Math.max(6, Math.round(25 - gap * 16));
  } else if (wordsPerSec > 3.2) {
    const gap = wordsPerSec - 3.2;
    paceScore = Math.max(8, Math.round(25 - gap * 14));
  }

  // 3. Ideal duration (target 25–45s for YouTube Shorts) (0–25)
  let durationScore = 25;
  if (effectiveDurationSec < 25) {
    const gap = 25 - effectiveDurationSec;
    durationScore = Math.max(10, Math.round(25 - gap * 0.9));
  } else if (effectiveDurationSec > 45) {
    const gap = effectiveDurationSec - 45;
    durationScore = Math.max(8, Math.round(25 - gap * 1.1));
  }

  // 4. Seamless loop & CTA ending (0–20)
  const lastText = (
    short.scenes[short.scenes.length - 1]?.text ?? short.ctaEnglish
  )
    .trim()
    .toLowerCase();
  let loopScore = 6;
  if (lastText.endsWith('—') || lastText.endsWith('...')) loopScore += 7;
  if (
    lastText.includes('watch') ||
    lastText.includes('loop') ||
    lastText.includes('again') ||
    lastText.includes('why')
  ) {
    loopScore += 4;
  }
  if (
    lastText.includes('comment') ||
    lastText.includes('follow') ||
    lastText.includes('subscribe') ||
    lastText.includes('guess')
  ) {
    loopScore += 3;
  }
  loopScore = Math.min(20, loopScore);

  const totalScore = Math.max(
    0,
    Math.min(100, hookScore + paceScore + durationScore + loopScore)
  );

  const grade: RetentionAnalysis['grade'] =
    totalScore >= 88
      ? 'מצוין ל-Shorts'
      : totalScore >= 74
        ? 'חזק מאוד'
        : totalScore >= 58
          ? 'טוב — ניתן לשדרג'
          : 'זקוק לחיזוק';

  const tipsHebrew: string[] = [];
  if (hookScore < 24) {
    tipsHebrew.push('חזקו את ה-Hook בפתיחה עם מילת עצירה כמו Stop, Wait או Why.');
  }
  if (wordsPerSec < 2.6) {
    tipsHebrew.push(`הקצב איטי מעט (${wordsPerSec} מילים/שנ׳). היעד המומלץ הוא 2.6–3.2 — נסו להעלות מהירות או לקצר משכים.`);
  } else if (wordsPerSec > 3.2) {
    tipsHebrew.push(`הקצב מהיר מדי (${wordsPerSec} מילים/שנ׳). האטו מעט כדי שהצופים יספיקו לקרוא.`);
  }
  if (effectiveDurationSec < 25) {
    tipsHebrew.push(`הסרטון קצר (${effectiveDurationSec} שנ׳). אורך אידיאלי לשימור גבוה הוא 25–45 שניות.`);
  } else if (effectiveDurationSec > 45) {
    tipsHebrew.push(`הסרטון ארוך (${effectiveDurationSec} שנ׳). צמצמו ל-25–45 שניות למקסימום השלמת צפייה.`);
  }
  if (loopScore < 16) {
    tipsHebrew.push('סיימו עם משפט פתוח או מקף (—) שמתחבר חזרה לפתיחה ליצירת Loop חלק.');
  }
  if (tipsHebrew.length === 0) {
    tipsHebrew.push('מבנה ויראלי חזק! Hook חד, קצב אידיאלי וסיום שמושך צפייה חוזרת.');
  }

  return {
    totalScore,
    grade,
    hookScore,
    paceScore,
    durationScore,
    loopScore,
    wordsPerSec,
    totalWords,
    effectiveDurationSec,
    tipsHebrew,
  };
}

export function autoOptimizeShort(short: OneClickShortData): {
  short: OneClickShortData;
  recommendedSpeed: 1.1;
} {
  const scenes = short.scenes.map((s) => ({ ...s }));
  const targetWpsAtSpeed = 2.9 * 1.1; // Because preview/export runs at 1.1x

  // 1. Punch up Hook if missing strong opener
  if (scenes[0]) {
    const h = scenes[0].text.trim();
    if (!/^(stop|wait|never|why|watch)/i.test(h)) {
      scenes[0].text = `Stop scrolling — ${h.charAt(0).toLowerCase()}${h.slice(1)}`;
    }
    scenes[0].iconType = scenes[0].iconType ?? 'lightning';
  }

  // 2. Make ending seamlessly loopable with CTA
  const lastIdx = scenes.length - 1;
  if (lastIdx >= 1) {
    const last = scenes[lastIdx].text.trim();
    if (!last.endsWith('—') && !last.endsWith('...')) {
      const cleaned = last.replace(/[.!?]+$/, '');
      scenes[lastIdx].text = `${cleaned} — which is exactly why you should—`;
    }
    scenes[lastIdx].iconType = scenes[lastIdx].iconType ?? 'loop';
  }

  // 3. Tune each scene's duration so effective pace at 1.1x lands inside 2.6–3.2 WPS
  const tunedScenes = scenes.map((s) => {
    const wc = s.text.trim().split(/\s+/).filter(Boolean).length;
    const idealDur = Math.max(2.6, Math.min(8.5, Number((wc / targetWpsAtSpeed).toFixed(1))));
    return {
      ...s,
      durationSec: idealDur,
    };
  });

  return {
    short: recalculateShortData(short, tunedScenes),
    recommendedSpeed: 1.1,
  };
}

/**
 * Enhancer 1: Rewrites Scene 1 into a tighter, sharper scroll-stopping Hook.
 */
export function sharpenShortHook(short: OneClickShortData): OneClickShortData {
  const scenes = short.scenes.map((s) => ({ ...s }));
  if (!scenes[0]) return short;

  const cleanTopic = short.topic.trim().replace(/[?.!]+$/, '');
  const shortTopic =
    cleanTopic.length > 52 ? `${cleanTopic.slice(0, 49).trim()}...` : cleanTopic;
  const current = scenes[0].text.trim();

  const candidateHooks = [
    `Stop scrolling. Nobody tells you this about ${shortTopic}.`,
    `Wait — your instincts about ${shortTopic} are dead wrong.`,
    `99% of people miss this shocking truth about ${shortTopic}.`,
    `Watch this before you forget why ${shortTopic} happens.`,
  ];

  // Pick a sharper alternative that differs from the current line
  const nextHook =
    candidateHooks.find((h) => h.toLowerCase() !== current.toLowerCase()) ??
    candidateHooks[0];

  scenes[0].text = nextHook;
  scenes[0].label = 'HOOK';
  scenes[0].iconType = 'lightning';
  scenes[0].durationSec = Math.max(2.6, Math.min(4.4, Number((nextHook.split(/\s+/).length / 3.0).toFixed(1))));

  return recalculateShortData(short, scenes);
}

/**
 * Enhancer 2: Trims filler words in Scenes 2-4 and calibrates pacing to 2.7–3.2 WPS (24–32s).
 */
export function tightenShortPacing(short: OneClickShortData): {
  short: OneClickShortData;
  recommendedSpeed: 1.1;
} {
  const fillerPatterns: RegExp[] = [
    /\b(it turns out that|the thing is that|the truth is that|you need to know that)\s+/gi,
    /\b(basically|actually|literally|honestly|frankly|really|simply|just|quite|very)\s+/gi,
    /\b(in fact|you see|right now|for a moment|in other words|believe it or not),?\s+/gi,
  ];

  const scenes = short.scenes.map((s, idx) => {
    let text = s.text.trim();
    if (idx >= 1 && idx <= Math.min(3, short.scenes.length - 2)) {
      for (const rx of fillerPatterns) {
        text = text.replace(rx, '');
      }
      // Clean double spaces & re-capitalize sentence starts
      text = text
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+([.,!?])/g, '$1')
        .trim();
      if (text.length > 0) {
        text = text.charAt(0).toUpperCase() + text.slice(1);
      }
    }

    const words = text.split(/\s+/).filter(Boolean);
    const targetEffectiveWps = 2.95;
    // Account for 1.1x playback speed so effective WPS stays in 2.7–3.2 range
    const rawDuration = (words.length / targetEffectiveWps) * 1.1;
    const clampedDur = Math.max(3.0, Math.min(7.2, Number(rawDuration.toFixed(1))));

    return {
      ...s,
      text: text || s.text,
      durationSec: clampedDur,
    };
  });

  // Scale total duration gently into the 24–32s sweet spot
  const totalRaw = scenes.reduce((acc, s) => acc + s.durationSec, 0) / 1.1;
  if (totalRaw > 32) {
    const ratio = 30 / totalRaw;
    for (const s of scenes) {
      s.durationSec = Math.max(2.6, Number((s.durationSec * ratio).toFixed(1)));
    }
  } else if (totalRaw < 24) {
    const ratio = 25 / Math.max(1, totalRaw);
    for (const s of scenes) {
      s.durationSec = Math.min(8.2, Number((s.durationSec * ratio).toFixed(1)));
    }
  }

  return {
    short: recalculateShortData(short, scenes),
    recommendedSpeed: 1.1,
  };
}

/**
 * Enhancer 3: Strengthens Scene 5 ending so it bridges seamlessly back into Scene 1 (loop).
 */
export function strengthenShortLoop(short: OneClickShortData): OneClickShortData {
  const scenes = short.scenes.map((s) => ({ ...s }));
  const lastIdx = scenes.length - 1;
  if (lastIdx < 1) return short;

  const hookFirstWords = (scenes[0]?.text ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9\s']/g, '')
    .split(/\s+/)
    .slice(0, 3)
    .join(' ')
    .toLowerCase();

  let baseText = scenes[lastIdx].text
    .trim()
    .replace(/\s*[—–-]\s*which is (?:exactly )?why.*$/i, '')
    .replace(/\s*and that's (?:exactly )?why.*$/i, '')
    .replace(/[.!?…—–-]+$/, '')
    .trim();

  if (!baseText) {
    baseText = 'Most people never catch it the first time';
  }

  const bridge = hookFirstWords
    ? ` — and that's why you have to remember: ${hookFirstWords}...`
    : ' — which is exactly why you should watch from the start...';

  scenes[lastIdx].text = `${baseText}${bridge}`;
  scenes[lastIdx].iconType = 'loop';
  scenes[lastIdx].label = 'LOOP CTA';
  const wc = scenes[lastIdx].text.split(/\s+/).filter(Boolean).length;
  scenes[lastIdx].durationSec = Math.max(3.6, Math.min(7.5, Number((wc / 2.9).toFixed(1))));

  return recalculateShortData(short, scenes);
}

function formatSrtTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const clampedMs = Math.min(999, ms);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
    seconds
  ).padStart(2, '0')},${String(clampedMs).padStart(3, '0')}`;
}

export function buildSrtSubtitles(
  short: OneClickShortData,
  speed = 1.0
): string {
  const safeSpeed = Math.max(0.5, speed);
  let cursor = 0;
  const blocks: string[] = [];

  short.scenes.forEach((scene, idx) => {
    const scaledDur = scene.durationSec / safeSpeed;
    const start = cursor;
    const end = cursor + scaledDur;
    cursor = end;
    blocks.push(
      `${idx + 1}\n${formatSrtTimestamp(start)} --> ${formatSrtTimestamp(end)}\n${scene.text.trim()}\n`
    );
  });

  return blocks.join('\n');
}

export type ImageQualityTier = 'ai-hd' | 'verified-photo' | 'fallback';

export function classifyImageQuality(sourceHeader?: string | null): {
  tier: ImageQualityTier;
  label: 'AI HD' | 'Verified Photo' | 'Fallback';
} {
  const s = (sourceHeader || '').toLowerCase().trim();
  if (!s || s.includes('picsum') || s.includes('fallback') || s.includes('gradient') || s.includes('placeholder')) {
    return { tier: 'fallback', label: 'Fallback' };
  }
  if (
    s.includes('ai') ||
    s.includes('flux') ||
    s.includes('turbo') ||
    s.includes('pollinations') ||
    s.includes('imagen')
  ) {
    return { tier: 'ai-hd', label: 'AI HD' };
  }
  return { tier: 'verified-photo', label: 'Verified Photo' };
}

export function buildImageFingerprint(
  blobSize: number,
  sourceUrlHeader?: string | null,
  sourceTag?: string | null
): string {
  const rawUrl = (sourceUrlHeader || '').trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl, 'https://placeholder.local');
      const normalized = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
      if (normalized && normalized !== '/') return normalized;
    } catch {
      return rawUrl.split('?')[0].toLowerCase();
    }
  }
  return `${(sourceTag || 'photo').toLowerCase()}:${blobSize}`;
}

export function findDuplicateSceneNumbers(
  fingerprints: Record<number, string>
): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  const orderedScenes = Object.keys(fingerprints)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  for (const sceneNum of orderedScenes) {
    const fp = fingerprints[sceneNum];
    if (!fp) continue;
    if (seen.has(fp)) {
      duplicates.push(sceneNum);
    } else {
      seen.add(fp);
    }
  }
  return duplicates;
}
