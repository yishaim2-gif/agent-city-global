import { NextRequest, NextResponse } from 'next/server';
import type {
  AgentApiRequest,
  DistributionOutput,
  ScenePrompt,
  ScriptScene,
  ScriptwriterOutput,
  TrendHunterOutput,
  TrendIdea,
  VisualDirectorOutput,
} from '@/types/agent-city';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function GET() {
  const hasServerGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasServerSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );

  return NextResponse.json({
    hasServerGeminiKey,
    hasServerSupabase,
  });
}

function buildSystemInstruction(): string {
  return `You are an elite 4-agent AI production studio called "Agent City Global" (עיר הסוכנים GLOBAL), engineered to create viral, high-retention ENGLISH-language vertical short-form videos (YouTube Shorts, Instagram Reels, TikTok) for an international US/UK audience.

The operator uses a Hebrew studio interface, so you MUST follow strict language rules per field:
1. Return ONLY valid raw JSON matching the exact requested schema. No markdown fences, no preamble, no explanations.
2. Every field ending with "English" (and "visualStyle") MUST be written in sharp, native, idiomatic US/UK English designed for maximum retention and CTR.
3. Every field ending with "Hebrew" MUST be written in crisp, natural Israeli Hebrew (for the operator to review quickly).
4. Optimize relentlessly for the first 2 seconds (scroll-stopping hook), tight pacing, rewatchability, and seamless loops where applicable.`;
}

function buildAgentPrompt(body: AgentApiRequest): string {
  switch (body.agent) {
    case 'trend_hunter': {
      const previousList =
        body.previousTitles && body.previousTitles.length > 0
          ? body.previousTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')
          : 'None yet.';

      return `ROLE: Agent 1 — Trend Hunter (צייד הטרנדים)
USER TOPIC / NICHE (may be in Hebrew or English): "${body.topic}"
REQUESTED STYLE: "${body.style}"

PREVIOUS PROJECT TITLES (DO NOT repeat or make close variations of any of these):
${previousList}

TASK:
Generate exactly 5 distinct, original, scroll-stopping YouTube Shorts / Reels / TikTok concepts tailored specifically for a global US/UK English-speaking audience.
If the topic was written in Hebrew, translate and culturally adapt the concepts so they resonate globally (never sound like a literal translation).

For each idea provide:
- id: 1 through 5
- titleEnglish: Punchy viral title/concept name in English (max 8 words)
- hookEnglish: Exact first 2-second visual/verbal hook in sharp English
- summaryHebrew: Concise 1-2 sentence explanation in natural Hebrew so the Israeli creator can evaluate the concept fast
- loopMechanicEnglish: How the ending loops seamlessly back to the start or drives instant rewatches (in English)
- viralScore: Realistic integer score between 74 and 98 (differentiate honestly, don't give every idea 97)

Return JSON with this exact shape:
{
  "ideas": [
    {
      "id": 1,
      "titleEnglish": "...",
      "hookEnglish": "...",
      "summaryHebrew": "...",
      "loopMechanicEnglish": "...",
      "viralScore": 91
    }
  ]
}`;
    }

    case 'scriptwriter': {
      return `ROLE: Agent 2 — Scriptwriter (התסריטאי)
TOPIC: "${body.topic}"
STYLE: "${body.style}"
APPROVED CONCEPT:
- Title (EN): "${body.selectedIdea.titleEnglish}"
- Hook (EN): "${body.selectedIdea.hookEnglish}"
- Loop Mechanic (EN): "${body.selectedIdea.loopMechanicEnglish}"
- Summary (HE): "${body.selectedIdea.summaryHebrew}"

TASK:
Write a punchy, high-retention 15 to 40 second ENGLISH-language script optimized for YouTube Shorts / Reels / TikTok.
Rules:
- Open Scene 1 immediately with the hook in the first 2 seconds — zero fluff, zero "Hey guys welcome back".
- Divide into 4 to 6 tight scenes where the sum of durationSec equals 15–40 seconds (typically 25–38s, or tighter 15–24s for pure visual loops).
- For Visual-First / physics / optical illusion styles, keep spoken narration minimal and hyper-intriguing (or punchy whisper/commentary) so visuals breathe!
- Craft the final scene so it connects naturally back into Scene 1 for a seamless loop whenever appropriate.
- fullNarrationEnglish: Complete continuous voiceover script ready for recording or TTS.
- loopConnectionNoteHebrew: 1–2 crisp sentences in Hebrew explaining how the editing/narration connects the end back to the start (or why the ending drives rewatches).

Return JSON with this exact shape:
{
  "totalDurationSec": 28,
  "fullNarrationEnglish": "...",
  "loopConnectionNoteHebrew": "...",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 5,
      "visualEnglish": "Exact visual description of what happens on screen",
      "narrationEnglish": "Exact spoken line in punchy US/UK English",
      "onScreenTextEnglish": "Short bold caption text (2-5 words)"
    }
  ]
}`;
    }

    case 'visual_director': {
      const scenesBlock = body.scriptData.scenes
        .map(
          (s) =>
            `Scene ${s.sceneNumber} (${s.durationSec}s): visual="${s.visualEnglish}" | narration="${s.narrationEnglish}" | onScreen="${s.onScreenTextEnglish}"`
        )
        .join('\n');

      return `ROLE: Agent 3 — Visual Director (הבמאי הוויזואלי) — Expert in Google Flow / Veo video prompting
TOPIC: "${body.topic}"
STYLE: "${body.style}"
APPROVED TITLE: "${body.selectedIdea.titleEnglish}"
LOOP NOTE: "${body.scriptData.loopConnectionNoteHebrew}"

SCRIPT SCENES:
${scenesBlock}

TASK:
1. Define characterAndStyleBibleEnglish: A locked, hyper-consistent visual reference in English covering subject/character appearance (or key object/material physics if non-character visual-first), environment/set, wardrobe/textures, color palette, lens choice, and lighting rules so EVERY generated clip feels shot on the exact same production.
2. Define visualStyle: A concise English cinematic tag line (e.g., "Photorealistic macro studio cinema, anamorphic depth of field, moody cool-to-warm contrast").
3. For every one of the ${body.scriptData.scenes.length} scenes, generate a rich, ready-to-paste English prompt optimized for Google Flow / Veo:
   - MUST explicitly specify vertical 9:16 aspect ratio.
   - MUST repeat key consistency cues from characterAndStyleBibleEnglish (so Veo keeps exact visual continuity across independent generations).
   - MUST include exact camera movement (e.g., smooth push-in, locked tripod macro, FPV glide, whip pan), physical action/motion, lighting/reflections, photorealistic/cinematic detail, and audio/SFX cues (no burned-in subtitles or gibberish text).
   - On the final scene, include seamless loop framing matching Scene 1's opening composition where appropriate.
4. Provide directorNoteHebrew: Short, practical Hebrew directing/editing note (transition, pacing, or cut point) for each scene.

Return JSON with this exact shape:
{
  "characterAndStyleBibleEnglish": "Detailed locked consistency bible in English...",
  "visualStyle": "Concise English cinematic style...",
  "scenePrompts": [
    {
      "sceneNumber": 1,
      "veoPromptEnglish": "Vertical 9:16 aspect ratio, photorealistic cinematic shot, ...",
      "directorNoteHebrew": "הערת בימוי קצרה בעברית"
    }
  ]
}`;
    }

    case 'distribution_manager': {
      return `ROLE: Agent 4 — Distribution Manager (מנהל ההפצה) — Global YouTube Shorts / Reels / TikTok Growth & SEO Strategist
TOPIC: "${body.topic}"
STYLE: "${body.style}"
TITLE: "${body.selectedIdea.titleEnglish}"
HOOK: "${body.selectedIdea.hookEnglish}"
FULL NARRATION (EN): "${body.scriptData.fullNarrationEnglish}"
STYLE BIBLE (EN): "${body.visualPrompts.characterAndStyleBibleEnglish}"
VISUAL STYLE: "${body.visualPrompts.visualStyle}"

TASK:
Build an international high-CTR distribution pack in English (plus 1 crisp Hebrew strategy tip):
- titlesEnglish: Array of 4 curiosity-driven, scroll-stopping YouTube Shorts / Reels titles in native English (short, punchy, zero spammy clickbait).
- descriptionEnglish: Tight SEO-friendly English description (2–4 lines + subtle prompt to watch again/comment).
- hashtagsEnglish: Array of 8–10 high-performing global English hashtags (each starting with #, mixing broad like #shorts and niche tags).
- pinnedCommentCTAEnglish: One smart, short English pinned comment designed to spark debates, guesses, or replay comments.
- thumbnailPromptEnglish: Ready-to-paste vertical 9:16 English image prompt for Nano Banana / Gemini to create a striking high-CTR thumbnail/cover consistent with characterAndStyleBibleEnglish, bold composition, dramatic lighting, clean negative space, NO garbled text.
- strategyTipHebrew: One sharp practical tip in Hebrew for the creator (best US/UK posting window in Israel time, retention tweak, or comment-pinning move).

Return JSON with this exact shape:
{
  "titlesEnglish": ["...", "...", "...", "..."],
  "descriptionEnglish": "...",
  "hashtagsEnglish": ["#shorts", "#..."],
  "pinnedCommentCTAEnglish": "...",
  "thumbnailPromptEnglish": "Vertical 9:16 high-CTR cover image, ...",
  "strategyTipHebrew": "..."
}`;
    }
  }
}

function parseJsonLoose(rawText: string): unknown {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(withoutFences.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Malformed JSON response');
  }
}

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validateAndNormalizeOutput(
  agent: AgentApiRequest['agent'],
  parsed: unknown
):
  | TrendHunterOutput
  | ScriptwriterOutput
  | VisualDirectorOutput
  | DistributionOutput {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('תגובת ה-AI אינה אובייקט JSON תקין.');
  }
  const obj = parsed as Record<string, unknown>;

  if (agent === 'trend_hunter') {
    if (!Array.isArray(obj.ideas) || obj.ideas.length === 0) {
      throw new Error('צייד הטרנדים לא החזיר רשימת רעיונות תקינה.');
    }
    const ideas: TrendIdea[] = obj.ideas
      .slice(0, 5)
      .map((item, idx) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        const titleEnglish = asNonEmptyString(rec.titleEnglish);
        const hookEnglish = asNonEmptyString(rec.hookEnglish);
        const summaryHebrew = asNonEmptyString(rec.summaryHebrew);
        if (!titleEnglish || !hookEnglish || !summaryHebrew) return null;
        const rawScore = Number(rec.viralScore);
        const viralScore = Number.isFinite(rawScore)
          ? Math.max(1, Math.min(100, Math.round(rawScore)))
          : 84;
        return {
          id: Number.isFinite(Number(rec.id)) ? Number(rec.id) : idx + 1,
          titleEnglish,
          hookEnglish,
          summaryHebrew,
          loopMechanicEnglish:
            asNonEmptyString(rec.loopMechanicEnglish) ??
            'End frame visually resets to the opening shot for a seamless replay.',
          viralScore,
        };
      })
      .filter((x): x is TrendIdea => x !== null);

    if (ideas.length < 3) {
      throw new Error('התקבלו מעט מדי רעיונות תקינים מצייד הטרנדים.');
    }
    return { ideas };
  }

  if (agent === 'scriptwriter') {
    if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
      throw new Error('התסריטאי לא החזיר סצנות תקינות.');
    }
    const scenes: ScriptScene[] = obj.scenes
      .map((item, idx) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        const visualEnglish = asNonEmptyString(rec.visualEnglish);
        const narrationEnglish = asNonEmptyString(rec.narrationEnglish);
        if (!visualEnglish) return null;
        const rawDuration = Number(rec.durationSec);
        const durationSec = Number.isFinite(rawDuration)
          ? Math.max(2, Math.min(20, Math.round(rawDuration)))
          : 6;
        return {
          sceneNumber: Number.isFinite(Number(rec.sceneNumber))
            ? Number(rec.sceneNumber)
            : idx + 1,
          durationSec,
          visualEnglish,
          narrationEnglish: narrationEnglish ?? '(Visual-only beat — SFX & ambient audio)',
          onScreenTextEnglish: asNonEmptyString(rec.onScreenTextEnglish) ?? '',
        };
      })
      .filter((x): x is ScriptScene => x !== null);

    if (scenes.length === 0) {
      throw new Error('לא נמצאו סצנות תקינות בתסריט.');
    }

    const computedDuration = scenes.reduce((sum, s) => sum + s.durationSec, 0);
    const rawTotal = Number(obj.totalDurationSec);
    const totalDurationSec =
      Number.isFinite(rawTotal) && rawTotal >= 10 && rawTotal <= 90
        ? Math.round(rawTotal)
        : computedDuration;

    const fullNarrationEnglish =
      asNonEmptyString(obj.fullNarrationEnglish) ??
      scenes.map((s) => s.narrationEnglish).join(' ');

    return {
      totalDurationSec,
      fullNarrationEnglish,
      loopConnectionNoteHebrew:
        asNonEmptyString(obj.loopConnectionNoteHebrew) ??
        'חתכו את הפריים האחרון ישירות לפריים הפתיחה כדי ליצור לופ חלק שמעודד צפיות חוזרות.',
      scenes,
    };
  }

  if (agent === 'visual_director') {
    const characterAndStyleBibleEnglish = asNonEmptyString(
      obj.characterAndStyleBibleEnglish
    );
    const visualStyle = asNonEmptyString(obj.visualStyle);
    if (
      !characterAndStyleBibleEnglish ||
      !Array.isArray(obj.scenePrompts) ||
      obj.scenePrompts.length === 0
    ) {
      throw new Error('הבמאי הוויזואלי לא החזיר Style Bible ופרומפטים תקינים.');
    }

    const scenePrompts: ScenePrompt[] = obj.scenePrompts
      .map((item, idx) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        const veoPromptEnglish = asNonEmptyString(rec.veoPromptEnglish);
        if (!veoPromptEnglish) return null;
        return {
          sceneNumber: Number.isFinite(Number(rec.sceneNumber))
            ? Number(rec.sceneNumber)
            : idx + 1,
          veoPromptEnglish,
          directorNoteHebrew: asNonEmptyString(rec.directorNoteHebrew) ?? '',
        };
      })
      .filter((x): x is ScenePrompt => x !== null);

    if (scenePrompts.length === 0) {
      throw new Error('לא התקבלו פרומפטים תקינים מהבמאי הוויזואלי.');
    }

    return {
      characterAndStyleBibleEnglish,
      visualStyle: visualStyle ?? 'Photorealistic vertical 9:16 cinema',
      scenePrompts,
    };
  }

  // distribution_manager
  const titlesEnglish = Array.isArray(obj.titlesEnglish)
    ? obj.titlesEnglish
        .map((t) => asNonEmptyString(t))
        .filter((t): t is string => t !== null)
    : [];
  const descriptionEnglish = asNonEmptyString(obj.descriptionEnglish);
  const hashtagsEnglish = Array.isArray(obj.hashtagsEnglish)
    ? obj.hashtagsEnglish
        .map((h) => asNonEmptyString(h))
        .filter((h): h is string => h !== null)
        .map((h) => (h.startsWith('#') ? h : `#${h.replace(/\s+/g, '')}`))
    : [];
  const pinnedCommentCTAEnglish = asNonEmptyString(obj.pinnedCommentCTAEnglish);
  const thumbnailPromptEnglish = asNonEmptyString(obj.thumbnailPromptEnglish);
  const strategyTipHebrew = asNonEmptyString(obj.strategyTipHebrew);

  if (titlesEnglish.length === 0 || !descriptionEnglish || !thumbnailPromptEnglish) {
    throw new Error('מנהל ההפצה לא החזיר חבילת הפצה מלאה.');
  }

  return {
    titlesEnglish,
    descriptionEnglish,
    hashtagsEnglish,
    pinnedCommentCTAEnglish:
      pinnedCommentCTAEnglish ?? 'Did you spot the loop on the first watch? Comment below!',
    thumbnailPromptEnglish,
    strategyTipHebrew:
      strategyTipHebrew ??
      'לקהל אמריקאי פרסמו סביב 16:00–20:00 או 01:00–03:00 שעון ישראל, ונעצו מיד את התגובה שמעודדת דיון.',
  };
}

function mapGeminiHttpError(
  status: number,
  rawMessage: string
): { status: number; message: string } {
  const lower = rawMessage.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission denied')
  ) {
    return {
      status: 401,
      message:
        'מפתח ה-Gemini API אינו תקין או שאין לו הרשאה. בדקו את המפתח בחלון "הגדרות" ונסו שוב.',
    };
  }

  if (status === 429 || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      message:
        'הגעתם למגבלת הקצב או המכסה החינמית של Gemini (429). המתינו כדקה ולחצו "נסה שוב" — כל השלבים הקודמים נשמרו.',
    };
  }

  if (status === 404) {
    return {
      status: 502,
      message: 'המודל gemini-2.5-flash לא נמצא או לא זמין כרגע עבור המפתח שהוזן.',
    };
  }

  if (status === 503 || status === 500 || status === 504) {
    return {
      status: 503,
      message: 'שרתי Gemini עמוסים זמנית. המתינו מספר שניות ולחצו "נסה שוב".',
    };
  }

  return {
    status: 502,
    message: `שגיאה בקריאה ל-Gemini (${status}). בדקו את החיבור ואת מפתח ה-API ונסו שוב.`,
  };
}

export async function POST(req: NextRequest) {
  let body: AgentApiRequest;
  try {
    body = (await req.json()) as AgentApiRequest;
  } catch {
    return NextResponse.json(
      { error: 'בקשה לא תקינה לשרת (JSON שגוי).' },
      { status: 400 }
    );
  }

  if (!body?.agent || !body?.topic?.trim()) {
    return NextResponse.json(
      { error: 'חסרים נתוני חובה (סוכן או נושא).' },
      { status: 400 }
    );
  }

  const headerKey = req.headers.get('x-gemini-api-key')?.trim() ?? '';
  const envKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  const apiKey = headerKey || envKey;

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'לא הוגדר מפתח Gemini API. פתחו את "הגדרות" בפינה העליונה והדביקו מפתח חינמי מ-Google AI Studio.',
      },
      { status: 401 }
    );
  }

  if (body.agent === 'scriptwriter' && !body.selectedIdea) {
    return NextResponse.json(
      { error: 'חסר רעיון מאושר עבור התסריטאי.' },
      { status: 400 }
    );
  }
  if (body.agent === 'visual_director' && (!body.selectedIdea || !body.scriptData)) {
    return NextResponse.json(
      { error: 'חסר תסריט מאושר עבור הבמאי הוויזואלי.' },
      { status: 400 }
    );
  }
  if (
    body.agent === 'distribution_manager' &&
    (!body.selectedIdea || !body.scriptData || !body.visualPrompts)
  ) {
    return NextResponse.json(
      { error: 'חסרים נתוני תסריט או בימוי עבור מנהל ההפצה.' },
      { status: 400 }
    );
  }

  const prompt = buildAgentPrompt(body);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction() }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.8,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let rawError = '';
      try {
        const errJson = (await response.json()) as {
          error?: { message?: string; status?: string };
        };
        rawError = `${errJson.error?.status ?? ''} ${errJson.error?.message ?? ''}`;
      } catch {
        rawError = await response.text().catch(() => '');
      }
      const mapped = mapGeminiHttpError(response.status, rawError);
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }

    const geminiJson = (await response.json()) as {
      candidates?: Array<{
        finishReason?: string;
        content?: { parts?: Array<{ text?: string }> };
      }>;
      promptFeedback?: { blockReason?: string };
    };

    if (geminiJson.promptFeedback?.blockReason) {
      return NextResponse.json(
        {
          error:
            'הנושא נחסם על ידי מסנני הבטיחות של Gemini. נסו לנסח את הנושא או הזווית אחרת.',
        },
        { status: 422 }
      );
    }

    const firstCandidate = geminiJson.candidates?.[0];
    const parts = firstCandidate?.content?.parts ?? [];
    const rawText = parts
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!rawText) {
      return NextResponse.json(
        {
          error:
            'Gemini החזיר תגובה ריקה. ייתכן שהבקשה נתקלה במגבלת בטיחות או עומס — נסו שוב.',
        },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = parseJsonLoose(rawText);
    } catch {
      return NextResponse.json(
        {
          error:
            'הסוכן החזיר פורמט JSON לא תקין הפעם. לחצו "נסה שוב" כדי להריץ את השלב מחדש.',
        },
        { status: 502 }
      );
    }

    try {
      const normalized = validateAndNormalizeOutput(body.agent, parsed);
      return NextResponse.json({ data: normalized });
    } catch (validationErr) {
      const message =
        validationErr instanceof Error
          ? validationErr.message
          : 'פלט הסוכן לא תאם למבנה הנדרש.';
      return NextResponse.json({ error: message }, { status: 502 });
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        {
          error:
            'הפנייה ל-Gemini ארכה זמן רב מדי (Timeout). לחצו "נסה שוב" — כל השלבים הקודמים נשמרו.',
        },
        { status: 504 }
      );
    }
    return NextResponse.json(
      {
        error:
          'אירעה שגיאת תקשורת מול שרתי Gemini. בדקו את חיבור האינטרנט ונסו שוב.',
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
