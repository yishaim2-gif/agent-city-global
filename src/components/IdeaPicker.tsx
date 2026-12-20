'use client';

import { Check, Loader2, RefreshCw, Repeat2, Sparkles, TrendingUp } from 'lucide-react';
import type { TrendIdea } from '@/types/agent-city';

interface IdeaPickerProps {
  ideas: TrendIdea[];
  selectedIdeaId: number | null;
  isBusy: boolean;
  onSelect: (idea: TrendIdea) => void;
  onApprove: () => void;
  onRegenerate: () => void;
}

export function IdeaPicker({
  ideas,
  selectedIdeaId,
  isBusy,
  onSelect,
  onApprove,
  onRegenerate,
}: IdeaPickerProps) {
  const selectedIdea = ideas.find((i) => i.id === selectedIdeaId) ?? null;

  return (
    <section
      aria-label="בחירת רעיון לאישור"
      className="studio-surface rounded-2xl border border-cyan-400/25 p-5 shadow-xl shadow-black/35 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 text-[11px] font-semibold text-amber-100">
              שלב 1 · עצירת אישור
            </span>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              צייד הטרנדים איתר 5 רעיונות בינלאומיים
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            בחרו רעיון אחד להפקה מלאה. הכותרת וה-Hook באנגלית (כפי שיישמעו לצופים) עם תקציר קצר בעברית לבדיקה מהירה.
          </p>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={onRegenerate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/40 hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
          <span>הצע 5 רעיונות חדשים</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {ideas.map((idea) => {
          const isSelected = idea.id === selectedIdeaId;
          const scoreColor =
            idea.viralScore >= 90
              ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15'
              : idea.viralScore >= 84
                ? 'text-cyan-200 border-cyan-400/35 bg-cyan-500/15'
                : 'text-amber-200 border-amber-400/35 bg-amber-500/15';

          return (
            <button
              key={idea.id}
              type="button"
              disabled={isBusy}
              onClick={() => onSelect(idea)}
              className={`group relative flex h-full flex-col rounded-2xl border p-4 text-right transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-cyan-300 bg-cyan-500/12 ring-2 ring-cyan-400/25 shadow-[0_0_28px_-12px_rgba(34,211,238,0.65)]'
                  : 'border-white/10 bg-slate-950/75 hover:border-white/25 hover:bg-zinc-900/80'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${scoreColor}`}
                >
                  <TrendingUp className="h-3 w-3" />
                  <span>{idea.viralScore}/100</span>
                </span>
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-cyan-300 bg-cyan-300 text-slate-950'
                      : 'border-white/20 bg-white/5 text-transparent group-hover:border-white/40'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
              </div>

              <div
                dir="ltr"
                className="mt-3 w-full rounded-xl border border-white/8 bg-black/30 p-3 text-left"
              >
                <div className="text-sm font-bold leading-snug text-white">
                  {idea.titleEnglish}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-cyan-200/95">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    HOOK:{' '}
                  </span>
                  &ldquo;{idea.hookEnglish}&rdquo;
                </p>
              </div>

              <p className="mt-3 w-full text-xs leading-relaxed text-zinc-200">
                {idea.summaryHebrew}
              </p>

              <div
                dir="ltr"
                className="mt-auto w-full pt-3 text-left text-[11px] leading-relaxed text-zinc-400"
              >
                <div className="flex items-start gap-1.5 border-t border-white/8 pt-2.5">
                  <Repeat2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-300" />
                  <span>{idea.loopMechanicEnglish}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-zinc-300">
          {selectedIdea ? (
            <span>
              נבחר:{' '}
              <strong dir="ltr" className="font-semibold text-cyan-200">
                {selectedIdea.titleEnglish}
              </strong>
            </span>
          ) : (
            <span className="text-zinc-400">
              לחצו על אחד הכרטיסים כדי לבחור את הרעיון לייצור.
            </span>
          )}
        </div>

        <button
          type="button"
          id="approve-idea-btn"
          disabled={!selectedIdea || isBusy}
          onClick={onApprove}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-purple-400 via-cyan-400 to-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-purple-500/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto cursor-pointer"
        >
          {isBusy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>מריץ את התסריטאי, הבמאי וההפצה...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>אשר רעיון והמשך לייצור אוטומטי</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
