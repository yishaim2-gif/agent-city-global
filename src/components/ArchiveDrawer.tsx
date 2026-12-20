'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  FolderOpen,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PROJECT_STATUSES, STATUS_BADGE_STYLES } from '@/lib/constants';
import type { ProjectStatus, StorageMode, VideoProject } from '@/types/agent-city';

interface ArchiveDrawerProps {
  open: boolean;
  projects: VideoProject[];
  storageMode: StorageMode;
  activeProjectId: string | null;
  onClose: () => void;
  onOpenProject: (project: VideoProject) => void;
  onUpdateStatus: (id: string, status: ProjectStatus) => void;
  onDeleteProject: (id: string) => void;
}

export function ArchiveDrawer({
  open,
  projects,
  storageMode,
  activeProjectId,
  onClose,
  onOpenProject,
  onUpdateStatus,
  onDeleteProject,
}: ArchiveDrawerProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'הכל'>('הכל');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'הכל' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.topic.toLowerCase().includes(q) ||
        p.style.toLowerCase().includes(q) ||
        (p.selected_idea?.titleEnglish.toLowerCase().includes(q) ?? false) ||
        (p.selected_idea?.summaryHebrew.toLowerCase().includes(q) ?? false)
      );
    });
  }, [projects, query, statusFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="פרויקטים שמורים"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="סגור ארכיון"
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
      />

      {/* Drawer panel (anchored on the right side in RTL via justify-start) */}
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-white/12 bg-slate-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Archive className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                פרויקטים שמורים ({projects.length})
              </h2>
              <p className="text-[11px] text-zinc-400">
                מקור אחסון:{' '}
                {storageMode === 'supabase' ? 'Supabase (ענן)' : 'אחסון מקומי בדפדפן'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-zinc-900 p-2 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
            aria-label="סגור"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="space-y-3 border-b border-white/8 px-5 py-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              dir="auto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי נושא, כותרת אנגלית או סגנון..."
              className="w-full rounded-xl border border-white/10 bg-zinc-900/80 py-2 pr-9 pl-3 text-xs text-white placeholder:text-zinc-500 focus:border-cyan-400/50 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['הכל', ...PROJECT_STATUSES] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        {/* Project list */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 py-12 text-center">
              <Archive className="h-8 w-8 text-zinc-600" />
              <p className="mt-3 text-sm font-medium text-zinc-300">
                {projects.length === 0
                  ? 'אין עדיין פרויקטים שמורים'
                  : 'לא נמצאו פרויקטים תואמים לסינון'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                ברגע שתאשרו רעיון מהתחנה הראשונה, הוא יישמר כאן אוטומטית.
              </p>
            </div>
          ) : (
            filtered.map((project) => {
              const isCurrent = project.id === activeProjectId;
              const isConfirming = confirmDeleteId === project.id;
              const createdLabel = new Date(project.created_at).toLocaleDateString('he-IL', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              });

              return (
                <article
                  key={project.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isCurrent
                      ? 'border-cyan-400/45 bg-cyan-500/8'
                      : 'border-white/10 bg-zinc-900/65 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                            STATUS_BADGE_STYLES[project.status]
                          }`}
                        >
                          {project.status}
                        </span>
                        <span className="text-[10px] text-zinc-500">{createdLabel}</span>
                      </div>
                      {project.selected_idea?.titleEnglish ? (
                        <h3
                          dir="ltr"
                          className="mt-2 truncate text-right text-sm font-bold text-white"
                        >
                          {project.selected_idea.titleEnglish}
                        </h3>
                      ) : (
                        <h3 className="mt-2 truncate text-sm font-bold text-white">
                          {project.topic}
                        </h3>
                      )}
                      <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                        נושא: {project.topic} · {project.style}
                      </p>
                    </div>
                  </div>

                  {/* Completion chips */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px]">
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        project.script_data
                          ? 'bg-purple-500/15 text-purple-200'
                          : 'bg-white/5 text-zinc-500'
                      }`}
                    >
                      תסריט {project.script_data ? '✓' : '—'}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        project.visual_prompts
                          ? 'bg-amber-500/15 text-amber-200'
                          : 'bg-white/5 text-zinc-500'
                      }`}
                    >
                      Veo {project.visual_prompts ? '✓' : '—'}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        project.distribution_data
                          ? 'bg-emerald-500/15 text-emerald-200'
                          : 'bg-white/5 text-zinc-500'
                      }`}
                    >
                      הפצה {project.distribution_data ? '✓' : '—'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={project.status}
                        onChange={(e) =>
                          onUpdateStatus(project.id, e.target.value as ProjectStatus)
                        }
                        aria-label="שינוי סטטוס"
                        className="rounded-lg border border-white/12 bg-slate-950 px-2 py-1 text-[11px] text-zinc-200 focus:border-cyan-400/50 focus:outline-none"
                      >
                        {PROJECT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(project.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-400 cursor-pointer"
                          >
                            אשר מחיקה
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-white/12 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/5 cursor-pointer"
                          >
                            ביטול
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(project.id)}
                          aria-label="מחק פרויקט"
                          className="rounded-lg border border-white/10 p-1.5 text-zinc-400 transition-colors hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenProject(project);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 cursor-pointer"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>פתח פרויקט</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
