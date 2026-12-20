-- ============================================================
-- עיר הסוכנים GLOBAL (Agent City Global) — Supabase Schema
-- הריצו קובץ זה ב-Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

CREATE TABLE IF NOT EXISTS public.videos (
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

-- אם הטבלה כבר קיימת ללא עמודת style, שורה זו תוסיף אותה בבטחה
ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS style TEXT NOT NULL DEFAULT 'ויזואלי / לופים ופיזיקה (Visual-First)';

-- אינדקס לשליפה מהירה של פרויקטים לפי תאריך יצירה
CREATE INDEX IF NOT EXISTS videos_created_at_idx
  ON public.videos (created_at DESC);

-- הפעלת Row Level Security (RLS)
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

-- מדיניות גישה לסטודיו אישי / מפתח anon (לשימוש פנימי ללא מערכת התחברות)
-- לשימוש רב-משתמשים בפרודקשן מומלץ להוסיף עמודת user_id ולהגביל ל-auth.uid() = user_id.
DROP POLICY IF EXISTS "Allow studio anon read" ON public.videos;
CREATE POLICY "Allow studio anon read"
  ON public.videos FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow studio anon insert" ON public.videos;
CREATE POLICY "Allow studio anon insert"
  ON public.videos FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow studio anon update" ON public.videos;
CREATE POLICY "Allow studio anon update"
  ON public.videos FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow studio anon delete" ON public.videos;
CREATE POLICY "Allow studio anon delete"
  ON public.videos FOR DELETE
  TO anon, authenticated
  USING (true);
