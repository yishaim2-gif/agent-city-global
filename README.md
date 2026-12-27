# עיר הסוכנים GLOBAL (Agent City Global)

סטודיו AI דו-לשוני (ממשק עברית RTL + תוכן אנגלי בינלאומי) ליצירת סרטוני **YouTube Shorts / Reels / TikTok** אנכיים (`1080×1920`, `9:16`) מוכנים להעלאה בלחיצה אחת.

## פיצ'רים עיקריים
- **כפתור יצירה וייצוא אוטומטי בקליק אחד (`1-Click Full Auto Produce`):** כותב תסריט אנגלי → שולף 5 תמונות `9:16` אמיתיות → מקליט קריינות אנגלית ומוזיקה מסונכרנת → מייצא קובץ וידאו `1080×1920` (עד `8Mbps` / `192kbps`).
- **4 פרופילי ערוץ מוכנים לרווחים (Monetization Presets):** `MindFacts Daily`, `Space & Time Mysteries`, `Future AI Secrets`, `Hidden History Vault` (כולל מהירויות `0.95x–1.2x`).
- **25 נושאים ויראליים ב-8 קטגוריות:** `Psychology Facts`, `Mind-Blowing Science`, `Space Mysteries`, `History Secrets`, `AI and Tech`, `Stoic Life Rules`, `Hidden Human Body Facts`, `Billionaire Habits`.
- **מנוע תמונות רב-מקורי (`/api/scene-image`):** Pollinations AI (עם ניהול cooldown ל-`HTTP 402`), `Pexels API` (אופציונלי), `NASA Images API` לחלל/פיזיקה, `Wikipedia OpenSearch + PageImages` (עד `1600px`, העדפת portrait `9:16` וסינון תרשימים/שחור-לבן), ו-`Wikimedia Commons` — עם מטמון LRU של 40 תמונות וכפתור **"רענן רק תמונות חלשות"**.
- **עריכה קולנועית וכתוביות ויראליות:** מעברי `Crossfade + Whip-Zoom` (`200ms`), Panning אופקי חכם לתמונות landscape, כרטיס `Hook` פתיחה מונפש (`2.2s`), `Film Grain` עדין, `Color Grade` אחיד, פס התקדמות זוהר, `scrim` דינמי מאחורי הכתוביות, והדגשת מילות כוח ויראליות (`Hormozi Bold`, `Neon Glow`, `Minimal Glass`).
- **מיקסר אודיו מקצועי (`studio-audio-mixer.ts`):** קריינות אנגלית אמיתית לכל סצנה בנפרד (`/api/tts` עם `msedge-tts` ו-fallback אוטומטי), 4 מצבי מוזיקת רקע ללא זכויות יוצרים עם `Audio Ducking` אוטומטי, אפקטי `Whoosh`/`Pop`, `25ms` micro fade-in/out לכל clip ו-`DynamicsCompressor` מאוזן למובייל.
- **כלי עבודה וצמיחה ליוטיוב:**
  - סליידר ציר זמן אינטראקטיבי (`Timeline Scrubber`) עם 5 סמני סצנות וקיצורי מקלדת (`Space`, `←`/`→`)
  - כפתור השמעת סצנה בודדת בסטוריבורד ובעורך הסצנות
  - **2 סגנונות Thumbnail A/B** להורדה כ-PNG (`Bold Hook` ו-`Split Drama`) + קובץ כתוביות `.SRT` + כפתור **"הורד חבילת העלאה מלאה"**
  - כרטיס **YouTube SEO** עם 3 כותרות לניסוי CTR, תיאור קצר, האשטאגים ו-`Pin Comment`
  - **תור יומי של 3 סרטונים** (`Batch Shorts Queue`) ומדריך מהיר מתקפל להעלאה
  - **שחזור טיוטה אוטומטי** (`Auto-Save Draft` עם debounce של `800ms`) ו**בדיקת מוכנות מערכת** (`System Check`)

## הרצה מקומית (תואם Windows)
```bash
npm install
npm run dev
```
*(הסקריפט `dev` מוגדר כ-`next dev` ללא `--turbopack` לתאימות מלאה ל-Windows.)*

## פריסה מהירה ב-Vercel (ללא מפתחות API חובה!)
1. ייבאו את הריפוזיטורי ב-[Vercel](https://vercel.com/new) ולחצו **Deploy**.
2. **אין צורך באף מפתח API חובה** — התסריטים, הקריינות, התמונות (NASA / Wikipedia / Wikimedia / Pollinations), והאחסון המקומי (`localStorage`) עובדים מיד מהקופסה.
3. **שדרוגים אופציונליים בלבד (Environment Variables ב-Vercel):**
   - `GEMINI_API_KEY` — לשדרוג מחולל התסריטים ל-Gemini 2.5 Flash (ניתן גם להזין דרך כפתור "הגדרות" באפליקציה).
   - `PEXELS_API_KEY` — להוספת צילומי פורטרט מ-Pexels בשרשרת שליפת התמונות.
   - `NEXT_PUBLIC_SUPABASE_URL` ו-`NEXT_PUBLIC_SUPABASE_ANON_KEY` — לסנכרון ענן אופציונלי (סכמה מוכנה בקובץ `supabase-schema.sql`).
4. כל נתיבי ה-API הכבדים (`/api/scene-image`, `/api/tts`, `/api/short-script`) מוגדרים עם `export const maxDuration = 30;`.
