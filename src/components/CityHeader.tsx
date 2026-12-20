'use client';

import {
  Archive,
  Database,
  Globe2,
  HardDrive,
  KeyRound,
  Settings,
} from 'lucide-react';
import type { StorageMode } from '@/types/agent-city';

interface CityHeaderProps {
  storageMode: StorageMode;
  projectCount: number;
  hasGeminiKey: boolean;
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  onResetHome: () => void;
}

export function CityHeader({
  storageMode,
  projectCount,
  hasGeminiKey,
  onOpenArchive,
  onOpenSettings,
  onResetHome,
}: CityHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/8 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex items-center gap-3 text-right cursor-pointer"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-purple-500/20 shadow-[0_0_24px_-8px_rgba(34,211,238,0.55)] transition-transform group-hover:scale-105">
            <Globe2 className="h-5 w-5 text-cyan-300" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                עיר הסוכנים
              </span>
              <span
                dir="ltr"
                className="rounded-md border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-cyan-200"
              >
                GLOBAL
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              סטודיו דו-לשוני ל-Shorts ויראליים באנגלית (ממשק בעברית)
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            title="לחצו לחיבור או בדיקת Supabase"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              storageMode === 'supabase'
                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/18'
                : 'border-amber-400/25 bg-amber-500/10 text-amber-100/90 hover:bg-amber-500/18'
            }`}
          >
            {storageMode === 'supabase' ? (
              <>
                <Database className="h-3.5 w-3.5 text-emerald-300" />
                <span>מחובר ל-Supabase</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">
                  מצב מקומי - ניתן לחבר Supabase בהגדרות
                </span>
                <span className="sm:hidden">מצב מקומי</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            id="open-archive-btn"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-100 transition-all hover:border-cyan-400/40 hover:bg-zinc-800 cursor-pointer"
          >
            <Archive className="h-4 w-4 text-cyan-300" />
            <span>פרויקטים שמורים</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
              {projectCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            id="open-settings-btn"
            className="relative inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-100 transition-all hover:border-white/25 hover:bg-zinc-800 cursor-pointer"
          >
            <Settings className="h-4 w-4 text-zinc-300" />
            <span>הגדרות</span>
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                hasGeminiKey ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
              title={hasGeminiKey ? 'מפתח Gemini מוגדר' : 'חסר מפתח Gemini'}
            />
            {!hasGeminiKey && (
              <KeyRound className="hidden h-3.5 w-3.5 text-rose-300 sm:inline" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
