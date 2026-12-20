'use client';

import {
  Clapperboard,
  Clock,
  Download,
  FileText,
  Hash,
  Image as ImageIcon,
  Lightbulb,
  MessageSquareQuote,
  Plus,
  Repeat2,
  Rocket,
  ScrollText,
  Video,
} from 'lucide-react';
import { PROJECT_STATUSES, STATUS_BADGE_STYLES } from '@/lib/constants';
import { exportProjectFile } from '@/lib/export';
import { CopyButton } from './CopyButton';
import type {
  ProductionTab,
  ProjectStatus,
  VideoProject,
} from '@/types/agent-city';

interface ProductionPackProps {
  project: VideoProject;
  activeTab: ProductionTab;
  onTabChange: (tab: ProductionTab) => void;
  onStatusChange: (status: ProjectStatus) => void;
  onNewProject: () => void;
}

export function ProductionPack({
  project,
  activeTab,
  onTabChange,
  onStatusChange,
  onNewProject,
}: ProductionPackProps) {
  const { selected_idea: idea, script_data: script, visual_prompts: visuals, distribution_data: dist } =
    project;

  const allVeoPromptsText = visuals
    ? [
        `STYLE & CHARACTER BIBLE:\n${visuals.characterAndStyleBibleEnglish}`,
        `VISUAL STYLE:\n${visuals.visualStyle}`,
        ...visuals.scenePrompts.map(
          (p) => `SCENE ${p.sceneNumber}:\n${p.veoPromptEnglish}`
        ),
      ].join('\n\n')
    : '';

  const tabs: Array<{ id: ProductionTab; label: string; icon: React.ReactNode; ready: boolean }> = [
    {
      id: 'script',
      label: 'תסריט וסצנות (EN)',
      icon: <ScrollText className="h-4 w-4" />,
      ready: Boolean(script),
    },
    {
      id: 'prompts',
      label: 'פרומפטים לווידאו (Google Flow / Veo)',
      icon: <Video className="h-4 w-4" />,
      ready: Boolean(visuals),
    },
    {
      id: 'distribution',
      label: 'הפצה ו-Thumbnail (EN)',
      icon: <Rocket className="h-4 w-4" />,
      ready: Boolean(dist),
    },
  ];

  return (
    <section
      aria-label="תיק הפקה"
      className="studio-surface rounded-2xl border border-emerald-400/25 p-5 shadow-2xl shadow-black/40 sm:p-6"
    >
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 text-[11px] font-semibold text-emerald-200">
              תיק הפקה
            </span>
            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300">
              {project.style}
            </span>
            {script && (
              <span className="inline-flex items-center gap-1 rounded-md border border-purple-400/30 bg-purple-500/12 px-2 py-0.5 text-[11px] text-purple-200">
                <Clock className="h-3 w-3" />
                {script.totalDurationSec} שניות
              </span>
            )}
          </div>

          <h2
            dir="ltr"
            className="mt-2.5 text-right font-display text-xl font-bold text-white sm:text-2xl"
          >
            {idea?.titleEnglish || project.topic}
          </h2>
          {idea?.summaryHebrew && (
            <p className="mt-1 text-xs leading-relaxed text-zinc-400 sm:text-sm">
              {idea.summaryHebrew}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status switcher */}
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-slate-950/90 p-1">
            {PROJECT_STATUSES.map((status) => {
              const active = project.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onStatusChange(status)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? `border ${STATUS_BADGE_STYLES[status]}`
                      : 'border border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => exportProjectFile(project, 'md')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-cyan-400/40 hover:bg-zinc-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-cyan-300" />
            <span>ייצוא MD</span>
          </button>

          <button
            type="button"
            onClick={() => exportProjectFile(project, 'txt')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-cyan-400/40 hover:bg-zinc-800 cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-zinc-300" />
            <span>ייצוא TXT</span>
          </button>

          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-300 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>פרויקט חדש</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="חלקי תיק ההפקה"
        className="mt-5 flex flex-wrap gap-2 border-b border-white/8 pb-3"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
                isActive
                  ? 'border-white/25 bg-white/12 text-white shadow-sm'
                  : 'border-white/6 bg-slate-950/50 text-zinc-400 hover:border-white/15 hover:text-zinc-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {!tab.ready && (
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" title="טרם הופק" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-5">
        {activeTab === 'script' && (
          <div className="space-y-5">
            {!script ? (
              <p className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-sm text-zinc-400">
                התסריטאי עדיין לא השלים את הפקת התסריט עבור הפרויקט הזה.
              </p>
            ) : (
              <>
                {/* Loop connection note (Hebrew) */}
                {script.loopConnectionNoteHebrew && (
                  <div className="flex items-start gap-3 rounded-xl border border-purple-400/30 bg-purple-500/10 p-4">
                    <Repeat2 className="mt-0.5 h-5 w-5 shrink-0 text-purple-300" />
                    <div>
                      <h3 className="text-xs font-bold text-purple-200">
                        טיפ לופ חלק (Seamless Loop) לעריכה
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-200 sm:text-sm">
                        {script.loopConnectionNoteHebrew}
                      </p>
                    </div>
                  </div>
                )}

                {/* Full English Narration */}
                <div className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        קריינות מלאה באנגלית (מוכנה להקלטה / TTS)
                      </h3>
                      <p className="text-[11px] text-zinc-400">
                        משך יעד כולל: {script.totalDurationSec} שניות
                      </p>
                    </div>
                    <CopyButton
                      text={script.fullNarrationEnglish}
                      label="העתק קריינות מלאה"
                    />
                  </div>
                  <p
                    dir="ltr"
                    className="whitespace-pre-wrap rounded-lg border border-white/6 bg-black/35 p-3.5 text-left text-sm leading-relaxed text-zinc-100"
                  >
                    {script.fullNarrationEnglish}
                  </p>
                </div>

                {/* Scene cards */}
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {script.scenes.map((scene) => {
                    const sceneBlock = `Scene ${scene.sceneNumber} (${scene.durationSec}s)\nVisual: ${scene.visualEnglish}\nNarration: ${scene.narrationEnglish}\nOn-Screen Text: ${scene.onScreenTextEnglish}`;
                    return (
                      <article
                        key={scene.sceneNumber}
                        className="flex flex-col rounded-xl border border-white/10 bg-slate-950/75 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 items-center rounded-md border border-purple-400/30 bg-purple-500/15 px-2 text-xs font-bold text-purple-200">
                              סצנה {scene.sceneNumber}
                            </span>
                            <span className="font-mono text-xs text-zinc-400">
                              {scene.durationSec}s
                            </span>
                          </div>
                          <CopyButton text={sceneBlock} label="העתק סצנה" size="xs" />
                        </div>

                        <div dir="ltr" className="space-y-2.5 text-left text-xs leading-relaxed">
                          <div>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                              Visual
                            </span>
                            <p className="mt-0.5 text-zinc-200">{scene.visualEnglish}</p>
                          </div>
                          <div className="rounded-lg border border-purple-400/18 bg-purple-500/8 p-2.5">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-purple-300">
                              Voiceover / Narration
                            </span>
                            <p className="mt-0.5 font-medium text-white">
                              &ldquo;{scene.narrationEnglish}&rdquo;
                            </p>
                          </div>
                          {scene.onScreenTextEnglish && (
                            <div className="flex items-center gap-2 pt-1">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                                On-Screen:
                              </span>
                              <span className="rounded bg-white/10 px-2 py-0.5 font-semibold text-amber-200">
                                {scene.onScreenTextEnglish}
                              </span>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'prompts' && (
          <div className="space-y-5">
            {!visuals ? (
              <p className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-sm text-zinc-400">
                הבמאי הוויזואלי עדיין לא השלים את בניית הפרומפטים לפרויקט הזה.
              </p>
            ) : (
              <>
                {/* Style & Character Bible */}
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/8 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clapperboard className="h-4 w-4 text-amber-300" />
                      <h3 className="text-sm font-bold text-amber-100">
                        Character &amp; Style Bible (עקביות בין כל הקליפים)
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CopyButton
                        text={visuals.characterAndStyleBibleEnglish}
                        label="העתק Bible"
                        variant="accent"
                        size="xs"
                      />
                      <CopyButton
                        text={allVeoPromptsText}
                        label="העתק את כל הפרומפטים"
                        size="xs"
                      />
                    </div>
                  </div>

                  <p
                    dir="ltr"
                    className="rounded-lg border border-white/8 bg-black/40 p-3 text-left font-mono text-xs leading-relaxed text-zinc-100"
                  >
                    {visuals.characterAndStyleBibleEnglish}
                  </p>
                  <div dir="ltr" className="mt-2.5 flex items-center gap-2 text-left text-xs">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300/80">
                      Style Tag:
                    </span>
                    <span className="text-zinc-300">{visuals.visualStyle}</span>
                  </div>
                </div>

                {/* Per-Scene Veo Prompts */}
                <div className="space-y-3.5">
                  {visuals.scenePrompts.map((item) => (
                    <article
                      key={item.sceneNumber}
                      className="rounded-xl border border-white/10 bg-slate-950/80 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200">
                            סצנה {item.sceneNumber} · 9:16
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            מוכן להדבקה ב-Google Flow / Veo
                          </span>
                        </div>
                        <CopyButton
                          text={item.veoPromptEnglish}
                          label="העתק פרומפט"
                          copiedLabel="הועתק!"
                          variant="accent"
                        />
                      </div>

                      <div
                        dir="ltr"
                        className="rounded-lg border border-white/8 bg-black/45 p-3.5 text-left font-mono text-xs leading-relaxed text-zinc-100"
                      >
                        {item.veoPromptEnglish}
                      </div>

                      {item.directorNoteHebrew && (
                        <p className="mt-3 flex items-start gap-2 rounded-lg bg-white/4 px-3 py-2 text-xs leading-relaxed text-zinc-300">
                          <strong className="shrink-0 text-amber-200">הערת בימוי:</strong>
                          <span>{item.directorNoteHebrew}</span>
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'distribution' && (
          <div className="space-y-5">
            {!dist ? (
              <p className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-sm text-zinc-400">
                מנהל ההפצה עדיין לא השלים את חבילת ההפצה לפרויקט הזה.
              </p>
            ) : (
              <>
                {/* Strategy Tip (Hebrew) */}
                <div className="flex items-start gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                  <div>
                    <h3 className="text-xs font-bold text-emerald-200">
                      טיפ אסטרטגיה לקהל בינלאומי (US / UK)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-100 sm:text-sm">
                      {dist.strategyTipHebrew}
                    </p>
                  </div>
                </div>

                {/* Titles */}
                <div className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
                  <h3 className="mb-3 text-sm font-bold text-white">
                    הצעות לכותרות ויראליות (EN)
                  </h3>
                  <ul className="space-y-2">
                    {dist.titlesEnglish.map((title, idx) => (
                      <li
                        key={`${idx}-${title}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2.5 sm:flex-nowrap"
                      >
                        <div dir="ltr" className="min-w-0 flex-1 text-left text-sm font-medium text-white">
                          <span className="mr-2 font-mono text-xs text-emerald-300">
                            {idx + 1}.
                          </span>
                          {title}
                        </div>
                        <CopyButton text={title} label="העתק" size="xs" />
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Description */}
                  <div className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">תיאור לפרסום (EN)</h3>
                      <CopyButton text={dist.descriptionEnglish} label="העתק תיאור" size="xs" />
                    </div>
                    <p
                      dir="ltr"
                      className="whitespace-pre-wrap rounded-lg border border-white/8 bg-black/35 p-3 text-left text-xs leading-relaxed text-zinc-200 sm:text-sm"
                    >
                      {dist.descriptionEnglish}
                    </p>
                  </div>

                  {/* Hashtags + Pinned Comment */}
                  <div className="space-y-4">
                    <div className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
                          <Hash className="h-4 w-4 text-emerald-300" />
                          <span>האשטגים (EN)</span>
                        </h3>
                        <CopyButton
                          text={dist.hashtagsEnglish.join(' ')}
                          label="העתק הכל"
                          size="xs"
                        />
                      </div>
                      <div dir="ltr" className="flex flex-wrap gap-1.5 text-left">
                        {dist.hashtagsEnglish.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-200"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
                          <MessageSquareQuote className="h-4 w-4 text-cyan-300" />
                          <span>תגובה נעוצה מוצעת (Pinned Comment CTA)</span>
                        </h3>
                        <CopyButton
                          text={dist.pinnedCommentCTAEnglish}
                          label="העתק"
                          size="xs"
                        />
                      </div>
                      <p
                        dir="ltr"
                        className="rounded-lg border border-cyan-400/20 bg-cyan-500/8 p-3 text-left text-sm text-cyan-100"
                      >
                        {dist.pinnedCommentCTAEnglish}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Thumbnail Prompt */}
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/6 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-emerald-300" />
                      <h3 className="text-sm font-bold text-white">
                        פרומפט Thumbnail ל-Nano Banana / Gemini (9:16)
                      </h3>
                    </div>
                    <CopyButton
                      text={dist.thumbnailPromptEnglish}
                      label="העתק פרומפט"
                      copiedLabel="הועתק!"
                    />
                  </div>
                  <p
                    dir="ltr"
                    className="rounded-lg border border-white/8 bg-black/45 p-3.5 text-left font-mono text-xs leading-relaxed text-zinc-100"
                  >
                    {dist.thumbnailPromptEnglish}
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
