'use client';

import { useEffect, useRef } from 'react';
import { Activity, Trash2 } from 'lucide-react';
import { AGENT_BY_ID } from '@/lib/constants';
import type { CityLogEntry } from '@/types/agent-city';

interface LiveCityLogProps {
  logs: CityLogEntry[];
  onClear?: () => void;
}

const DOT_COLOR: Record<CityLogEntry['agent'], string> = {
  trend_hunter: 'bg-cyan-400',
  scriptwriter: 'bg-purple-400',
  visual_director: 'bg-amber-400',
  distribution_manager: 'bg-emerald-400',
  system: 'bg-zinc-400',
};

const TEXT_COLOR: Record<CityLogEntry['level'], string> = {
  info: 'text-zinc-200',
  success: 'text-emerald-200',
  warning: 'text-amber-200',
  error: 'text-rose-200',
};

export function LiveCityLog({ logs, onClear }: LiveCityLogProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs.length]);

  const latest = logs[logs.length - 1];

  return (
    <section
      aria-label="יומן פעילות חי"
      className="studio-surface rounded-2xl border border-white/10 p-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-white sm:text-sm">
              יומן העיר בשידור חי
            </h2>
            {latest && (
              <p className="line-clamp-1 text-[11px] text-zinc-400">
                עדכון אחרון: {latest.message}
              </p>
            )}
          </div>
        </div>
        {onClear && logs.length > 1 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-200 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            <span>נקה</span>
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-white/6 bg-slate-950/70 p-3"
      >
        {logs.length === 0 ? (
          <p className="text-xs text-zinc-500">
            העיר בהמתנה למשימה חדשה. הזינו נושא ולחצו &quot;הפעל את העיר&quot;.
          </p>
        ) : (
          logs.map((entry) => {
            const label =
              entry.agent === 'system' ? 'מרכז בקרה' : AGENT_BY_ID[entry.agent].name;
            return (
              <div
                key={entry.id}
                className="flex items-start gap-2.5 text-xs leading-relaxed"
              >
                <span className="mt-1 shrink-0 font-mono text-[10px] text-zinc-500">
                  {entry.timestamp}
                </span>
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[entry.agent]}`}
                />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-zinc-300">{label}: </span>
                  <span className={TEXT_COLOR[entry.level]}>{entry.message}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
