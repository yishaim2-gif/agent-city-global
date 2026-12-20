'use client';

import { Flame, Globe2, KeyRound, Loader2, Play, Sparkles } from 'lucide-react';
import { TOPIC_SUGGESTIONS, VIDEO_STYLES } from '@/lib/constants';
import type { VideoStyle } from '@/types/agent-city';

interface MissionControlProps {
  topic: string;
  style: VideoStyle;
  isBusy: boolean;
  hasGeminiKey: boolean;
  previousProjectCount: number;
  onTopicChange: (value: string) => void;
  onStyleChange: (value: VideoStyle) => void;
  onLaunch: () => void;
  onOpenSettings: () => void;
}

export function MissionControl({
  topic,
  style,
  isBusy,
  hasGeminiKey,
  previousProjectCount,
  onTopicChange,
  onStyleChange,
  onLaunch,
  onOpenSettings,
}: MissionControlProps) {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || isBusy) return;
    onLaunch();
  }

  return (
    <section
      aria-label="חדר הבקרה"
      className="studio-surface rounded-2xl border border-white/10 p-5 shadow-xl shadow-black/30 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-500/15 px-2 text-[11px] font-semibold text-cyan-200">
              שלב 0
            </span>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              חדר בקרה — משימה חדשה
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            הזינו נושא בעברית או באנגלית — הסוכנים יתרגמו תרבותית וייצרו הפקה מלאה באנגלית לקהל US/UK.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-white/5 px-2.5 py-1.5 text-[11px] text-zinc-300">
          <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
          <span>
            {previousProjectCount > 0
              ? `מוגן מכפילויות (${previousProjectCount} פרויקטים קודמים נשלחים לסוכן 1)`
              : 'יצירה מקורית לקהל בינלאומי'}
          </span>
        </div>
      </div>

      {!hasGeminiKey && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs text-amber-100 sm:text-sm">
            <KeyRound className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              כדי להפעיל את הסוכנים, הזינו מפתח Gemini API חינמי (לוקח 30 שניות) או הגדירו{' '}
              <code dir="ltr" className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">
                GEMINI_API_KEY
              </code>{' '}
              בקובץ <code dir="ltr" className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">.env.local</code>.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 rounded-lg border border-amber-300/40 bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-400/30 cursor-pointer"
          >
            הגדר מפתח API
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="topic-input"
            className="mb-2 block text-sm font-semibold text-zinc-100"
          >
            נושא או נישה לסרטון (עברית או אנגלית)
          </label>
          <div className="relative">
            <input
              id="topic-input"
              type="text"
              dir="auto"
              value={topic}
              onChange={(e) => onTopicChange(e.target.value)}
              disabled={isBusy}
              placeholder="לדוגמה: פיזיקה בלתי אפשרית ולופים חלקים, אשליות אופטיות, כוחות על מיותרים..."
              className="w-full rounded-xl border border-white/12 bg-slate-950/85 px-4 py-3.5 text-sm text-white placeholder:text-zinc-500 transition-all focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60"
            />
            <Sparkles className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-zinc-500">
              <Flame className="h-3 w-3 text-amber-400" />
              השראה מהירה:
            </span>
            {TOPIC_SUGGESTIONS.map((suggestion) => {
              const isEnglish = /^[A-Za-z0-9]/.test(suggestion);
              return (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isBusy}
                  dir={isEnglish ? 'ltr' : 'rtl'}
                  onClick={() => onTopicChange(suggestion)}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-cyan-100 disabled:opacity-50 cursor-pointer"
                >
                  {suggestion}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-zinc-100">
            סגנון ופורמט הפקה
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {VIDEO_STYLES.map((opt) => {
              const selected = style === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onStyleChange(opt.value)}
                  className={`flex flex-col rounded-xl border p-3 text-right transition-all cursor-pointer disabled:opacity-60 ${
                    selected
                      ? 'border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_24px_-12px_rgba(34,211,238,0.75)]'
                      : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-zinc-900/80'
                  }`}
                >
                  <span
                    className={`text-xs font-bold leading-snug ${
                      selected ? 'text-cyan-100' : 'text-zinc-100'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
          <p className="text-xs text-zinc-400">
            תחנה 1 תפיק 5 רעיונות ויראליים ותעצור לאישורכם לפני הרצת שאר הסוכנים (חיסכון במכסת API).
          </p>
          <button
            type="submit"
            id="launch-city-btn"
            disabled={isBusy || !topic.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-cyan-400 to-teal-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:from-cyan-300 hover:to-teal-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto cursor-pointer"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>מפעיל את העיר...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-slate-950" />
                <span>הפעל את העיר</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
