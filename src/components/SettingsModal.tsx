'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Save,
  X,
  XCircle,
} from 'lucide-react';
import { SUPABASE_SCHEMA_SQL } from '@/lib/constants';
import { testSupabaseConnection } from '@/lib/storage';
import { CopyButton } from './CopyButton';
import type { ServerConfigStatus, StudioSettings } from '@/types/agent-city';

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  serverConfig: ServerConfigStatus;
  onClose: () => void;
  onSave: (settings: StudioSettings) => void;
}

export function SettingsModal({
  open,
  settings,
  serverConfig,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey);
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(settings.supabaseAnonKey);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showSupabaseKey, setShowSupabaseKey] = useState(false);
  const [testingDb, setTestingDb] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  useEffect(() => {
    if (open) {
      setGeminiApiKey(settings.geminiApiKey);
      setSupabaseUrl(settings.supabaseUrl);
      setSupabaseAnonKey(settings.supabaseAnonKey);
      setTestResult(null);
    }
  }, [open, settings]);

  if (!open) return null;

  async function handleTestSupabase() {
    setTestingDb(true);
    setTestResult(null);
    const result = await testSupabaseConnection(supabaseUrl, supabaseAnonKey);
    setTestResult(result);
    setTestingDb(false);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      geminiApiKey: geminiApiKey.trim(),
      supabaseUrl: supabaseUrl.trim(),
      supabaseAnonKey: supabaseAnonKey.trim(),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="הגדרות הסטודיו"
    >
      <button
        type="button"
        aria-label="סגור הגדרות"
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-pointer"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-slate-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              הגדרות עיר הסוכנים
            </h2>
            <p className="text-xs text-zinc-400">
              ניהול מפתח Gemini API וחיבור אופציונלי ל-Supabase
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="rounded-lg border border-white/10 bg-zinc-900 p-2 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Gemini API Key Section */}
          <section className="space-y-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">
                  מפתח Gemini API (חינמי)
                </h3>
              </div>
              {serverConfig.hasServerGeminiKey && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>זמין גם מ-.env.local בשרת</span>
                </span>
              )}
            </div>

            {/* 3-step Hebrew guide */}
            <ol className="space-y-1.5 rounded-lg border border-white/8 bg-slate-950/70 p-3 text-xs leading-relaxed text-zinc-300">
              <li>
                <strong className="text-cyan-200">שלב 1:</strong> היכנסו ל-{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-cyan-300 underline decoration-cyan-400/40 underline-offset-2 hover:text-cyan-200"
                >
                  <span>Google AI Studio</span>
                  <ExternalLink className="h-3 w-3" />
                </a>{' '}
                והתחברו עם חשבון Google.
              </li>
              <li>
                <strong className="text-cyan-200">שלב 2:</strong> לחצו על{' '}
                <strong dir="ltr" className="font-mono text-[11px] text-zinc-100">
                  Create API key
                </strong>{' '}
                והעתיקו את המפתח החינמי שנוצר.
              </li>
              <li>
                <strong className="text-cyan-200">שלב 3:</strong> הדביקו אותו כאן ולחצו שמירה (המפתח נשמר רק בדפדפן שלכם ונשלח בכותרת מאובטחת{' '}
                <code dir="ltr" className="whitespace-nowrap font-mono text-[11px] text-zinc-200">
                  x-gemini-api-key
                </code>
                ).
              </li>
            </ol>

            <div className="relative">
              <input
                type={showGeminiKey ? 'text' : 'password'}
                dir="ltr"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="w-full rounded-xl border border-white/12 bg-slate-950 py-2.5 pr-3 pl-10 text-left font-mono text-xs text-white placeholder:text-zinc-600 focus:border-cyan-400/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey((v) => !v)}
                aria-label={showGeminiKey ? 'הסתר מפתח' : 'הצג מפתח'}
                className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                {showGeminiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {geminiApiKey && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setGeminiApiKey('')}
                  className="text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  נקה מפתח מהדפדפן
                </button>
              </div>
            )}
          </section>

          {/* Supabase Section */}
          <section className="space-y-3 rounded-xl border border-white/10 bg-zinc-900/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-300" />
                <h3 className="text-sm font-bold text-white">
                  חיבור ל-Supabase (אופציונלי)
                </h3>
              </div>
              {serverConfig.hasServerSupabase && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>מוגדר ב-.env.local</span>
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed text-zinc-400">
              ללא חיבור ל-Supabase האפליקציה שומרת את כל הפרויקטים בצורה חלקה ב-
              <code dir="ltr" className="mx-1 rounded bg-white/8 px-1 font-mono text-[11px]">
                localStorage
              </code>
              . כדי לסנכרן לענן, הריצו את ה-SQL שמתחת ב-Supabase SQL Editor והדביקו כאן את הפרטים.
            </p>

            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Supabase Project URL
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://your-project.supabase.co"
                  className="w-full rounded-xl border border-white/12 bg-slate-950 px-3 py-2 text-left font-mono text-xs text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Supabase Anon Public Key
                </label>
                <div className="relative">
                  <input
                    type={showSupabaseKey ? 'text' : 'password'}
                    dir="ltr"
                    value={supabaseAnonKey}
                    onChange={(e) => setSupabaseAnonKey(e.target.value)}
                    placeholder="eyJhbGciOi..."
                    autoComplete="off"
                    className="w-full rounded-xl border border-white/12 bg-slate-950 py-2 pr-3 pl-10 text-left font-mono text-xs text-white placeholder:text-zinc-600 focus:border-emerald-400/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSupabaseKey((v) => !v)}
                    aria-label={showSupabaseKey ? 'הסתר מפתח' : 'הצג מפתח'}
                    className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showSupabaseKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={testingDb}
                  onClick={handleTestSupabase}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                >
                  {testingDb && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>בדוק חיבור</span>
                </button>
                <CopyButton
                  text={SUPABASE_SCHEMA_SQL}
                  label="העתק supabase-schema.sql"
                  size="xs"
                />
              </div>

              {(supabaseUrl || supabaseAnonKey) && (
                <button
                  type="button"
                  onClick={() => {
                    setSupabaseUrl('');
                    setSupabaseAnonKey('');
                    setTestResult(null);
                  }}
                  className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  חזור למצב מקומי
                </button>
              )}
            </div>

            {testResult && (
              <div
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  testResult.ok
                    ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-100'
                    : 'border-rose-400/35 bg-rose-500/12 text-rose-100'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </section>

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/12 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              ביטול
            </button>
            <button
              type="submit"
              id="save-settings-btn"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-300 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>שמור הגדרות</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
