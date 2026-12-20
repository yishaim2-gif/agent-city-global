# עיר הסוכנים GLOBAL (Agent City Global)

סטודיו דו-לשוני מרובה-סוכנים (**ממשק עברי RTL + פלט אנגלי בינלאומי**) ליצירת סרטוני YouTube Shorts / Reels / TikTok ויראליים — מבוסס **Next.js 15**, **Tailwind CSS**, **Supabase** ו-**Gemini 2.5 Flash**.

## הפעלה מקומית (Windows / Mac / Linux)

> חשוב: הפרויקט מוגדר ללא `--turbopack` (`"dev": "next dev"`) לתאימות מלאה ב-Windows.

```bash
npm install
npm run dev
```

פתחו בדפדפן את `http://localhost:3000`.

## הגדרת מפתח Gemini API

יש שתי דרכים נוחות (ללא חיכוך):
1. **ישירות בדפדפן:** לחצו על **הגדרות** בפינה העליונה והדביקו מפתח חינמי מ-[Google AI Studio](https://aistudio.google.com/apikey). המפתח נשמר מקומית ב-`localStorage` ונשלח לשרת בכותרת `x-gemini-api-key`.
2. **דרך `.env.local`:** העתיקו את `.env.local.example` ל-`.env.local` ומלאו את `GEMINI_API_KEY`.

## חיבור ל-Supabase (אופציונלי)

ללא הגדרות Supabase האפליקציה פועלת אוטומטית במצב מקומי (`localStorage`). לחיבור ענן:
1. הריצו את תוכן הקובץ `supabase-schema.sql` ב-Supabase Dashboard ← **SQL Editor**.
2. הזינו את `NEXT_PUBLIC_SUPABASE_URL` ואת `NEXT_PUBLIC_SUPABASE_ANON_KEY` ב-`.env.local` **או** ישירות בחלון **הגדרות** באפליקציה.

## תהליך העבודה (4 סוכנים ברצף)

1. **צייד הטרנדים (Trend Hunter):** מייצר 5 רעיונות בינלאומיים באנגלית עם תקציר עברי ומנגנון לופ — ועוצר לאישור אנושי.
2. **התסריטאי (Scriptwriter):** כותב תסריט קצבי של 15–40 שניות באנגלית (כולל טיפ עריכה ללופ חלק בעברית).
3. **הבמאי הוויזואלי (Visual Director):** בונה `Character & Style Bible` ופרומפטים אנכיים `9:16` מוכנים ל-**Google Flow / Veo**.
4. **מנהל ההפצה (Distribution Manager):** מפיק כותרות, תיאור SEO, האשטגים, תגובה נעוצה ופרומפט Thumbnail ל-**Nano Banana / Gemini**.

## סקריפטים

- `npm run dev` — הרצת שרת פיתוח (`next dev`, ללא Turbopack)
- `npm run build` — בניית גרסת Production
- `npm run start` — הרצת גרסת Production
- `npm run lint` — בדיקת ESLint
