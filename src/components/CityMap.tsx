'use client';

import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  RotateCcw,
} from 'lucide-react';
import { AGENTS } from '@/lib/constants';
import { StationArtwork } from './StationArtwork';
import type { AgentId, AgentStatus, AgentStatusMap } from '@/types/agent-city';

interface CityMapProps {
  statuses: AgentStatusMap;
  errorAgent: AgentId | null;
  errorMessage: string | null;
  onRetryAgent: (agentId: AgentId) => void;
  onOpenSettings?: () => void;
}

const ACCENT_CLASSES: Record<
  'cyan' | 'purple' | 'amber' | 'emerald',
  {
    idleBorder: string;
    workingBorder: string;
    approvalBorder: string;
    doneBorder: string;
    badgeBg: string;
    labelText: string;
    arrowActive: string;
    dotColor: string;
  }
> = {
  cyan: {
    idleBorder: 'border-white/10 hover:border-cyan-400/30',
    workingBorder: 'border-cyan-400/80',
    approvalBorder: 'border-cyan-300 ring-2 ring-cyan-400/30',
    doneBorder: 'border-emerald-500/45',
    badgeBg: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    labelText: 'text-cyan-300',
    arrowActive: 'text-cyan-300',
    dotColor: 'bg-cyan-300',
  },
  purple: {
    idleBorder: 'border-white/10 hover:border-purple-400/30',
    workingBorder: 'border-purple-400/80',
    approvalBorder: 'border-purple-300 ring-2 ring-purple-400/30',
    doneBorder: 'border-emerald-500/45',
    badgeBg: 'bg-purple-500/15 text-purple-200 border-purple-400/35',
    labelText: 'text-purple-300',
    arrowActive: 'text-purple-300',
    dotColor: 'bg-purple-300',
  },
  amber: {
    idleBorder: 'border-white/10 hover:border-amber-400/30',
    workingBorder: 'border-amber-400/80',
    approvalBorder: 'border-amber-300 ring-2 ring-amber-400/30',
    doneBorder: 'border-emerald-500/45',
    badgeBg: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    labelText: 'text-amber-300',
    arrowActive: 'text-amber-300',
    dotColor: 'bg-amber-300',
  },
  emerald: {
    idleBorder: 'border-white/10 hover:border-emerald-400/30',
    workingBorder: 'border-emerald-400/80',
    approvalBorder: 'border-emerald-300 ring-2 ring-emerald-400/30',
    doneBorder: 'border-emerald-400/55',
    badgeBg: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
    labelText: 'text-emerald-300',
    arrowActive: 'text-emerald-300',
    dotColor: 'bg-emerald-300',
  },
};

function renderStatusBadge(status: AgentStatus, accent: (typeof ACCENT_CLASSES)['cyan']) {
  switch (status) {
    case 'working':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${accent.badgeBg}`}
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>עובד כרגע...</span>
        </span>
      );
    case 'awaiting_approval':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100">
          <PauseCircle className="h-3.5 w-3.5" />
          <span>ממתין לאישור</span>
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>הושלם</span>
        </span>
      );
    case 'error':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>שגיאה</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
          <Clock className="h-3 w-3" />
          <span>ממתין</span>
        </span>
      );
  }
}

export function CityMap({
  statuses,
  errorAgent,
  errorMessage,
  onRetryAgent,
  onOpenSettings,
}: CityMapProps) {
  const showKeyHint = Boolean(errorMessage?.includes('הגדרות') || errorMessage?.includes('API'));

  return (
    <section
      aria-label="מפת עיר הסוכנים"
      className="relative overflow-hidden rounded-2xl border border-white/10 city-horizon p-4 shadow-2xl shadow-black/40 sm:p-6"
    >
      {/* Subtle decorative horizon line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-cyan-500/0 via-cyan-400/35 to-emerald-400/0"
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
            מפת עיר הסוכנים
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
            4 סוכנים מתמחים פועלים ברצף: מהרעיון הוויראלי ועד חבילת הפצה מלאה באנגלית לשוק הבינלאומי
          </p>
        </div>
        <div
          dir="ltr"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-900/80 px-3 py-1 font-mono text-[11px] text-zinc-300"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>gemini-2.5-flash · EN Output</span>
        </div>
      </div>

      {/* 4 Stations connected right-to-left on desktop, top-to-bottom on mobile */}
      <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:gap-2">
        {AGENTS.map((agent, index) => {
          const status = statuses[agent.id];
          const accent = ACCENT_CLASSES[agent.accent];
          const nextAgent = AGENTS[index + 1];
          const nextStatus = nextAgent ? statuses[nextAgent.id] : null;
          const isTransferring =
            status === 'completed' &&
            (nextStatus === 'working' || nextStatus === 'completed');

          const borderClass =
            status === 'working'
              ? `${accent.workingBorder} animate-station-working`
              : status === 'awaiting_approval'
                ? accent.approvalBorder
                : status === 'completed'
                  ? accent.doneBorder
                  : status === 'error'
                    ? 'border-rose-400/65 ring-1 ring-rose-500/25'
                    : accent.idleBorder;

          return (
            <div key={agent.id} className="contents">
              <article
                style={
                  {
                    '--station-glow': agent.glowRgba,
                  } as React.CSSProperties
                }
                className={`relative flex flex-col justify-between rounded-2xl border bg-zinc-900/75 p-4 transition-all duration-300 ${borderClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/8 font-mono text-[11px] font-bold ${accent.labelText}`}
                      >
                        {agent.order}
                      </span>
                      <span className="truncate text-[11px] font-medium text-zinc-400">
                        {agent.district}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-base font-bold text-white">
                      {agent.name}
                    </h2>
                    <p
                      dir="ltr"
                      className="text-right font-mono text-[10px] tracking-wide text-zinc-500"
                    >
                      {agent.englishName}
                    </p>
                  </div>
                  <StationArtwork agentId={agent.id} status={status} />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                  {agent.role}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/8 pt-3">
                  {renderStatusBadge(status, accent)}
                  {status === 'error' && (
                    <button
                      type="button"
                      onClick={() => onRetryAgent(agent.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 transition-colors hover:bg-rose-500/30 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>נסה שוב</span>
                    </button>
                  )}
                </div>
              </article>

              {nextAgent && (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center py-0.5 lg:px-1"
                >
                  {/* Desktop RTL arrow pointing Left */}
                  <div className="relative hidden h-8 w-8 items-center justify-center lg:flex">
                    <div
                      className={`h-[2px] w-full rounded-full transition-colors duration-300 ${
                        isTransferring
                          ? 'bg-gradient-to-l from-cyan-400/70 to-emerald-400/70'
                          : 'bg-white/12'
                      }`}
                    />
                    <ArrowLeft
                      className={`absolute left-0 h-4 w-4 transition-colors duration-300 ${
                        isTransferring ? accent.arrowActive : 'text-zinc-600'
                      }`}
                    />
                    {status === 'completed' && nextStatus === 'working' && (
                      <span
                        className={`absolute h-2 w-2 rounded-full ${accent.dotColor} shadow-lg animate-packet-rtl`}
                      />
                    )}
                  </div>
                  {/* Mobile arrow pointing Down */}
                  <div className="relative flex h-7 w-7 items-center justify-center lg:hidden">
                    <ArrowDown
                      className={`h-4 w-4 ${
                        isTransferring ? accent.arrowActive : 'text-zinc-600'
                      }`}
                    />
                    {status === 'completed' && nextStatus === 'working' && (
                      <span
                        className={`absolute h-2 w-2 rounded-full ${accent.dotColor} animate-packet-down`}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Inline error recovery bar preserving all previous steps */}
      {errorAgent && errorMessage && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-500/40 bg-rose-950/55 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <div className="text-xs leading-relaxed text-rose-100 sm:text-sm">
              <strong className="font-semibold">
                עצירה בתחנת {AGENTS.find((a) => a.id === errorAgent)?.name}:{' '}
              </strong>
              <span>{errorMessage}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {showKeyHint && onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-zinc-800 cursor-pointer"
              >
                פתח הגדרות
              </button>
            )}
            <button
              type="button"
              onClick={() => onRetryAgent(errorAgent)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-400 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>נסה שוב</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
