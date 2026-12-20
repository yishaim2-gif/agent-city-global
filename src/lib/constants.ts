import type { AgentId, ProjectStatus, VideoStyle } from '@/types/agent-city';

export interface AgentMeta {
  id: AgentId;
  order: number;
  name: string;
  englishName: string;
  district: string;
  role: string;
  accent: 'cyan' | 'purple' | 'amber' | 'emerald';
  colorHex: string;
  glowRgba: string;
}

export const AGENTS: AgentMeta[] = [
  {
    id: 'trend_hunter',
    order: 1,
    name: 'צייד הטרנדים',
    englishName: 'Trend Hunter',
    district: 'מגדל המודיעין',
    role: 'מאתר 5 רעיונות ויראליים באנגלית לשוק הבינלאומי',
    accent: 'cyan',
    colorHex: '#22d3ee',
    glowRgba: 'rgba(34, 211, 238, 0.35)',
  },
  {
    id: 'scriptwriter',
    order: 2,
    name: 'התסריטאי',
    englishName: 'Scriptwriter',
    district: 'כיפת התסריטים',
    role: 'כותב תסריט קצבי של 15–40 שנ׳ באנגלית עם לופ חלק',
    accent: 'purple',
    colorHex: '#c084fc',
    glowRgba: 'rgba(192, 132, 252, 0.35)',
  },
  {
    id: 'visual_director',
    order: 3,
    name: 'הבמאי הוויזואלי',
    englishName: 'Visual Director',
    district: 'אולפן הקולנוע',
    role: 'בונה Style Bible ופרומפטים ל-Google Flow / Veo',
    accent: 'amber',
    colorHex: '#fbbf24',
    glowRgba: 'rgba(251, 191, 36, 0.35)',
  },
  {
    id: 'distribution_manager',
    order: 4,
    name: 'מנהל ההפצה',
    englishName: 'Distribution Manager',
    district: 'מרכז השידורים',
    role: 'מכין כותרות, SEO, תגובה נעוצה ופרומפט Thumbnail',
    accent: 'emerald',
    colorHex: '#34d399',
    glowRgba: 'rgba(52, 211, 153, 0.35)',
  },
];

export const AGENT_BY_ID: Record<AgentId, AgentMeta> = {
  trend_hunter: AGENTS[0],
  scriptwriter: AGENTS[1],
  visual_director: AGENTS[2],
  distribution_manager: AGENTS[3],
};

export interface VideoStyleOption {
  value: VideoStyle;
  label: string;
  description: string;
}

export const VIDEO_STYLES: VideoStyleOption[] = [
  {
    value: 'ויזואלי / לופים ופיזיקה (Visual-First)',
    label: 'ויזואלי / לופים ופיזיקה (Visual-First)',
    description: 'סיפוק ויזואלי, חוקי פיזיקה מנוגדים ולופים בלתי נגמרים',
  },
  {
    value: 'אשליות אופטיות ואתגרי עין',
    label: 'אשליות אופטיות ואתגרי עין',
    description: 'עצירת גלילה מיידית שגורמת לצופים לצפות פעמיים-שלוש',
  },
  {
    value: 'הומוריסטי / כוחות על',
    label: 'הומוריסטי / כוחות על',
    description: 'רעיונות אבסורדיים ומצחיקים שעובדים בכל שפה ותרבות',
  },
  {
    value: 'עובדות מפתיעות',
    label: 'עובדות מפתיעות',
    description: 'עובדות Mind-Blowing באנגלית חדה שמייצרות שמירות ושיתופים',
  },
  {
    value: 'סיפור מותח',
    label: 'סיפור מותח',
    description: 'מתח מהשנייה הראשונה, סקרנות גבוהה וטוויסט בלתי צפוי',
  },
];

export const TOPIC_SUGGESTIONS: string[] = [
  'פיזיקה בלתי אפשרית ולופים חלקים',
  'אשליות אופטיות',
  'כוחות על מיותרים',
  'עובדות מפתיעות',
  'Impossible miniature worlds',
  'Satisfying glass & liquid physics',
];

export const PROJECT_STATUSES: ProjectStatus[] = ['רעיון', 'בהפקה', 'פורסם'];

export const STATUS_BADGE_STYLES: Record<ProjectStatus, string> = {
  רעיון: 'border-cyan-500/35 bg-cyan-500/12 text-cyan-200',
  בהפקה: 'border-amber-500/35 bg-amber-500/12 text-amber-200',
  פורסם: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-200',
};

export const SUPABASE_SCHEMA_SQL = `CREATE TABLE IF NOT EXISTS public.videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  topic TEXT NOT NULL,
  style TEXT NOT NULL DEFAULT 'ויזואלי / לופים ופיזיקה (Visual-First)',
  status TEXT NOT NULL DEFAULT 'רעיון'
    CHECK (status IN ('רעיון', 'בהפקה', 'פורסם')),
  selected_idea JSONB,
  script_data JSONB,
  visual_prompts JSONB,
  distribution_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS style TEXT NOT NULL DEFAULT 'ויזואלי / לופים ופיזיקה (Visual-First)';

CREATE INDEX IF NOT EXISTS videos_created_at_idx
  ON public.videos (created_at DESC);

ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow studio anon read" ON public.videos;
CREATE POLICY "Allow studio anon read"
  ON public.videos FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow studio anon insert" ON public.videos;
CREATE POLICY "Allow studio anon insert"
  ON public.videos FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow studio anon update" ON public.videos;
CREATE POLICY "Allow studio anon update"
  ON public.videos FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow studio anon delete" ON public.videos;
CREATE POLICY "Allow studio anon delete"
  ON public.videos FOR DELETE TO anon, authenticated USING (true);`;
