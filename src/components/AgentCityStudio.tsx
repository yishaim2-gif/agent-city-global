'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Info,
  Layers,
  Wand2,
  X,
} from 'lucide-react';
import { AGENT_BY_ID, VIDEO_STYLES } from '@/lib/constants';
import {
  createUuid,
  deleteProject,
  loadProjects,
  loadStudioSettings,
  saveProject,
  saveStudioSettings,
  updateProjectStatus,
} from '@/lib/storage';
import { ArchiveDrawer } from './ArchiveDrawer';
import { CityHeader } from './CityHeader';
import { CityMap } from './CityMap';
import { IdeaPicker } from './IdeaPicker';
import { LiveCityLog } from './LiveCityLog';
import { MissionControl } from './MissionControl';
import { OneClickShortStudio } from './OneClickShortStudio';
import { ProductionPack } from './ProductionPack';
import { SettingsModal } from './SettingsModal';
import type {
  AgentApiRequest,
  AgentId,
  AgentStatusMap,
  CityLogEntry,
  DistributionOutput,
  ProductionTab,
  ProjectStatus,
  ScriptwriterOutput,
  ServerConfigStatus,
  StorageMode,
  StudioSettings,
  TrendHunterOutput,
  TrendIdea,
  VideoProject,
  VideoStyle,
  VisualDirectorOutput,
} from '@/types/agent-city';

const IDLE_STATUSES: AgentStatusMap = {
  trend_hunter: 'idle',
  scriptwriter: 'idle',
  visual_director: 'idle',
  distribution_manager: 'idle',
};

function formatNowTime(): string {
  return new Date().toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function statusesFromProject(project: VideoProject): AgentStatusMap {
  return {
    trend_hunter: project.selected_idea ? 'completed' : 'idle',
    scriptwriter: project.script_data ? 'completed' : 'idle',
    visual_director: project.visual_prompts ? 'completed' : 'idle',
    distribution_manager: project.distribution_data ? 'completed' : 'idle',
  };
}

export function AgentCityStudio() {
  const [settings, setSettings] = useState<StudioSettings>({
    geminiApiKey: '',
    supabaseUrl: '',
    supabaseAnonKey: '',
  });
  const [serverConfig, setServerConfig] = useState<ServerConfigStatus>({
    hasServerGeminiKey: false,
    hasServerSupabase: false,
  });
  const [storageMode, setStorageMode] = useState<StorageMode>('local');
  const [projects, setProjects] = useState<VideoProject[]>([]);

  const [topic, setTopic] = useState('');
  const [style, setStyle] = useState<VideoStyle>(VIDEO_STYLES[0].value);

  const [agentStatuses, setAgentStatuses] = useState<AgentStatusMap>(IDLE_STATUSES);
  const [errorAgent, setErrorAgent] = useState<AgentId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [ideas, setIdeas] = useState<TrendIdea[]>([]);
  const [selectedIdeaId, setSelectedIdeaId] = useState<number | null>(null);
  const [sessionSeenTitles, setSessionSeenTitles] = useState<string[]>([]);

  const [activeProject, setActiveProject] = useState<VideoProject | null>(null);
  const [activeTab, setActiveTab] = useState<ProductionTab>('script');
  const [isBusy, setIsBusy] = useState(false);

  const [studioMode, setStudioMode] = useState<'one_click' | 'multi_agent'>('one_click');
  const [logs, setLogs] = useState<CityLogEntry[]>([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' } | null>(
    null
  );

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const pushLog = useCallback(
    (
      agent: CityLogEntry['agent'],
      message: string,
      level: CityLogEntry['level'] = 'info'
    ) => {
      setLogs((prev) => [
        ...prev.slice(-60),
        {
          id: createUuid(),
          agent,
          message,
          level,
          timestamp: formatNowTime(),
        },
      ]);
    },
    []
  );

  const showToast = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Initial hydration: settings, server env availability, and projects
  useEffect(() => {
    const initialSettings = loadStudioSettings();
    setSettings(initialSettings);
    settingsRef.current = initialSettings;

    pushLog(
      'system',
      'עיר הסוכנים GLOBAL מוכנה לפעולה. כל הפרומפטים והתסריטים מופקים באנגלית בינלאומית.'
    );

    void (async () => {
      try {
        const res = await fetch('/api/agents', { cache: 'no-store' });
        if (res.ok) {
          const cfg = (await res.json()) as ServerConfigStatus;
          setServerConfig(cfg);
        }
      } catch {
        // Ignore silent status check failures
      }

      const loaded = await loadProjects(initialSettings);
      setProjects(loaded.projects);
      setStorageMode(loaded.mode);
      if (loaded.fallbackReason) {
        pushLog('system', loaded.fallbackReason, 'warning');
      } else if (loaded.mode === 'supabase') {
        pushLog('system', `מחובר ל-Supabase — נטענו ${loaded.projects.length} פרויקטים.`, 'success');
      }
    })();
  }, [pushLog]);

  const hasGeminiKey = Boolean(
    settings.geminiApiKey.trim() || serverConfig.hasServerGeminiKey
  );

  const previousTitles = useMemo(() => {
    const fromArchive = projects
      .map((p) => p.selected_idea?.titleEnglish)
      .filter((t): t is string => Boolean(t));
    return Array.from(new Set([...fromArchive, ...sessionSeenTitles])).slice(0, 40);
  }, [projects, sessionSeenTitles]);

  const callAgentApi = useCallback(async <T,>(payload: AgentApiRequest): Promise<T> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const localKey = settingsRef.current.geminiApiKey.trim();
    if (localKey) {
      headers['x-gemini-api-key'] = localKey;
    }

    const res = await fetch('/api/agents', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const json = (await res.json().catch(() => ({}))) as {
      data?: T;
      error?: string;
    };

    if (!res.ok || !json.data) {
      throw new Error(
        json.error || `שגיאה בתקשורת עם הסוכן (${res.status}). נסו שוב.`
      );
    }

    return json.data;
  }, []);

  const persistProject = useCallback(
    async (project: VideoProject): Promise<VideoProject> => {
      const result = await saveProject(project, settingsRef.current);
      setStorageMode(result.mode);
      if (result.fallbackReason) {
        pushLog('system', result.fallbackReason, 'warning');
      }
      setProjects((prev) => {
        const exists = prev.some((p) => p.id === result.project.id);
        const next = exists
          ? prev.map((p) => (p.id === result.project.id ? result.project : p))
          : [result.project, ...prev];
        return next.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
      return result.project;
    },
    [pushLog]
  );

  // Stage 1: Trend Hunter
  const runTrendHunter = useCallback(async () => {
    const cleanTopic = topic.trim();
    if (!cleanTopic) return;

    if (!hasGeminiKey) {
      setSettingsOpen(true);
      pushLog('system', 'נדרש מפתח Gemini API לפני הפעלת צייד הטרנדים.', 'warning');
      return;
    }

    setIsBusy(true);
    setErrorAgent(null);
    setErrorMessage(null);
    setActiveProject(null);
    setIdeas([]);
    setSelectedIdeaId(null);
    setAgentStatuses({
      trend_hunter: 'working',
      scriptwriter: 'idle',
      visual_director: 'idle',
      distribution_manager: 'idle',
    });

    pushLog(
      'trend_hunter',
      `סורק טרנדים בינלאומיים עבור "${cleanTopic}" בסגנון "${style}"...`
    );

    try {
      const output = await callAgentApi<TrendHunterOutput>({
        agent: 'trend_hunter',
        topic: cleanTopic,
        style,
        previousTitles,
      });

      setIdeas(output.ideas);
      setSessionSeenTitles((prev) => [
        ...prev,
        ...output.ideas.map((i) => i.titleEnglish),
      ]);
      setAgentStatuses({
        trend_hunter: 'awaiting_approval',
        scriptwriter: 'idle',
        visual_director: 'idle',
        distribution_manager: 'idle',
      });
      pushLog(
        'trend_hunter',
        `צייד הטרנדים איתר ${output.ideas.length} רעיונות ויראליים לשוק האמריקאי — ממתין לאישורכם.`,
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'שגיאה לא צפויה בהרצת צייד הטרנדים.';
      setErrorAgent('trend_hunter');
      setErrorMessage(msg);
      setAgentStatuses((prev) => ({ ...prev, trend_hunter: 'error' }));
      pushLog('trend_hunter', msg, 'error');
    } finally {
      setIsBusy(false);
    }
  }, [callAgentApi, hasGeminiKey, previousTitles, pushLog, style, topic]);

  // Stage 2: Automated chain starting from a specified agent (supports clean retry!)
  const runAutomatedChain = useCallback(
    async (
      startAgent: 'scriptwriter' | 'visual_director' | 'distribution_manager',
      seedProject: VideoProject
    ) => {
      if (!seedProject.selected_idea) return;

      if (!hasGeminiKey) {
        setSettingsOpen(true);
        pushLog('system', 'נדרש מפתח Gemini API להמשך הייצור.', 'warning');
        return;
      }

      setIsBusy(true);
      setErrorAgent(null);
      setErrorMessage(null);

      let workingProject: VideoProject = { ...seedProject };
      const order: Array<'scriptwriter' | 'visual_director' | 'distribution_manager'> = [
        'scriptwriter',
        'visual_director',
        'distribution_manager',
      ];
      const startIndex = order.indexOf(startAgent);

      try {
        for (let i = startIndex; i < order.length; i += 1) {
          const currentAgent = order[i];

          setAgentStatuses((prev) => ({
            ...prev,
            trend_hunter: 'completed',
            [currentAgent]: 'working',
          }));

          if (currentAgent === 'scriptwriter') {
            pushLog(
              'scriptwriter',
              `כותב תסריט קצבי באנגלית עבור "${workingProject.selected_idea!.titleEnglish}"...`
            );
            const scriptData = await callAgentApi<ScriptwriterOutput>({
              agent: 'scriptwriter',
              topic: workingProject.topic,
              style: workingProject.style,
              selectedIdea: workingProject.selected_idea!,
            });

            workingProject = {
              ...workingProject,
              status: workingProject.status === 'פורסם' ? 'פורסם' : 'בהפקה',
              script_data: scriptData,
            };
            workingProject = await persistProject(workingProject);
            setActiveProject(workingProject);
            setAgentStatuses((prev) => ({ ...prev, scriptwriter: 'completed' }));
            setActiveTab('script');
            pushLog(
              'scriptwriter',
              `התסריטאי סיים ${scriptData.scenes.length} סצנות (${scriptData.totalDurationSec} שנ׳) והעביר לבמאי הוויזואלי.`,
              'success'
            );
          } else if (currentAgent === 'visual_director') {
            if (!workingProject.script_data) {
              throw new Error('חסר תסריט מוקדם עבור הבמאי הוויזואלי.');
            }
            pushLog(
              'visual_director',
              'מגדיר Style Bible וכותב פרומפטים אנכיים (9:16) ל-Google Flow / Veo...'
            );
            const visualPrompts = await callAgentApi<VisualDirectorOutput>({
              agent: 'visual_director',
              topic: workingProject.topic,
              style: workingProject.style,
              selectedIdea: workingProject.selected_idea!,
              scriptData: workingProject.script_data,
            });

            workingProject = {
              ...workingProject,
              visual_prompts: visualPrompts,
            };
            workingProject = await persistProject(workingProject);
            setActiveProject(workingProject);
            setAgentStatuses((prev) => ({ ...prev, visual_director: 'completed' }));
            pushLog(
              'visual_director',
              `הבמאי הוויזואלי הפיק ${visualPrompts.scenePrompts.length} פרומפטים עקביים והעביר למנהל ההפצה.`,
              'success'
            );
          } else if (currentAgent === 'distribution_manager') {
            if (!workingProject.script_data || !workingProject.visual_prompts) {
              throw new Error('חסרים נתוני תסריט או בימוי עבור מנהל ההפצה.');
            }
            pushLog(
              'distribution_manager',
              'בונה כותרות SEO, האשטגים, תגובה נעוצה ופרומפט Thumbnail באנגלית...'
            );
            const distributionData = await callAgentApi<DistributionOutput>({
              agent: 'distribution_manager',
              topic: workingProject.topic,
              style: workingProject.style,
              selectedIdea: workingProject.selected_idea!,
              scriptData: workingProject.script_data,
              visualPrompts: workingProject.visual_prompts,
            });

            workingProject = {
              ...workingProject,
              distribution_data: distributionData,
            };
            workingProject = await persistProject(workingProject);
            setActiveProject(workingProject);
            setAgentStatuses((prev) => ({
              ...prev,
              distribution_manager: 'completed',
            }));
            pushLog(
              'distribution_manager',
              'מנהל ההפצה השלים את חבילת ההפצה הבינלאומית! תיק ההפקה מוכן לייצוא ולהעתקה.',
              'success'
            );
            showToast('תיק ההפקה הושלם ונשמר בהצלחה!');
          }
        }
      } catch (err) {
        const failedAt =
          !workingProject.script_data
            ? 'scriptwriter'
            : !workingProject.visual_prompts
              ? 'visual_director'
              : 'distribution_manager';
        const msg =
          err instanceof Error
            ? err.message
            : `שגיאה בתחנת ${AGENT_BY_ID[failedAt].name}.`;
        setErrorAgent(failedAt);
        setErrorMessage(msg);
        setActiveProject(workingProject);
        setAgentStatuses((prev) => ({ ...prev, [failedAt]: 'error' }));
        pushLog(failedAt, msg, 'error');
      } finally {
        setIsBusy(false);
      }
    },
    [callAgentApi, hasGeminiKey, persistProject, pushLog, showToast]
  );

  const handleApproveIdea = useCallback(async () => {
    const chosen = ideas.find((i) => i.id === selectedIdeaId);
    if (!chosen || isBusy) return;

    const draftProject: VideoProject = {
      id: createUuid(),
      topic: topic.trim(),
      style,
      status: 'רעיון',
      selected_idea: chosen,
      script_data: null,
      visual_prompts: null,
      distribution_data: null,
      created_at: new Date().toISOString(),
    };

    const saved = await persistProject(draftProject);
    setActiveProject(saved);
    setIdeas([]);
    setSelectedIdeaId(null);
    setAgentStatuses({
      trend_hunter: 'completed',
      scriptwriter: 'idle',
      visual_director: 'idle',
      distribution_manager: 'idle',
    });
    pushLog(
      'system',
      `הרעיון "${chosen.titleEnglish}" אושר ונשמר — מפעיל את שרשרת הייצור האוטומטית (2 ← 3 ← 4).`,
      'info'
    );

    await runAutomatedChain('scriptwriter', saved);
  }, [ideas, isBusy, persistProject, pushLog, runAutomatedChain, selectedIdeaId, style, topic]);

  const handleRetryAgent = useCallback(
    async (agentId: AgentId) => {
      if (isBusy) return;
      if (agentId === 'trend_hunter') {
        await runTrendHunter();
        return;
      }
      if (!activeProject) return;
      await runAutomatedChain(agentId, activeProject);
    },
    [activeProject, isBusy, runAutomatedChain, runTrendHunter]
  );

  const handleSaveSettings = useCallback(
    async (nextSettings: StudioSettings) => {
      saveStudioSettings(nextSettings);
      setSettings(nextSettings);
      settingsRef.current = nextSettings;
      const loaded = await loadProjects(nextSettings);
      setProjects(loaded.projects);
      setStorageMode(loaded.mode);
      if (loaded.fallbackReason) {
        pushLog('system', loaded.fallbackReason, 'warning');
      } else {
        pushLog(
          'system',
          loaded.mode === 'supabase'
            ? 'ההגדרות נשמרו. מחובר כעת ל-Supabase!'
            : 'ההגדרות נשמרו. האפליקציה פועלת במצב מקומי.',
          'success'
        );
      }
      showToast('ההגדרות נשמרו בהצלחה');
    },
    [pushLog, showToast]
  );

  const handleStatusChange = useCallback(
    async (id: string, status: ProjectStatus) => {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      setActiveProject((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
      const res = await updateProjectStatus(id, status, settingsRef.current);
      setStorageMode(res.mode);
      if (res.fallbackReason) {
        pushLog('system', res.fallbackReason, 'warning');
      }
      showToast(`הסטטוס עודכן ל"${status}"`, 'info');
    },
    [pushLog, showToast]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProject?.id === id) {
        setActiveProject(null);
        setAgentStatuses(IDLE_STATUSES);
        setErrorAgent(null);
        setErrorMessage(null);
      }
      const res = await deleteProject(id, settingsRef.current);
      setStorageMode(res.mode);
      if (res.fallbackReason) {
        pushLog('system', res.fallbackReason, 'warning');
      }
      showToast('הפרויקט נמחק מהארכיון', 'info');
    },
    [activeProject?.id, pushLog, showToast]
  );

  const handleOpenProject = useCallback(
    (project: VideoProject) => {
      setActiveProject(project);
      setTopic(project.topic);
      setStyle(project.style);
      setIdeas([]);
      setSelectedIdeaId(null);
      setErrorAgent(null);
      setErrorMessage(null);
      setAgentStatuses(statusesFromProject(project));
      setActiveTab(
        project.script_data
          ? 'script'
          : project.visual_prompts
            ? 'prompts'
            : 'distribution'
      );
      pushLog(
        'system',
        `נפתח פרויקט שמור: "${project.selected_idea?.titleEnglish || project.topic}".`,
        'info'
      );
    },
    [pushLog]
  );

  const handleResetHome = useCallback(() => {
    if (isBusy) return;
    setActiveProject(null);
    setIdeas([]);
    setSelectedIdeaId(null);
    setErrorAgent(null);
    setErrorMessage(null);
    setAgentStatuses(IDLE_STATUSES);
    setActiveTab('script');
  }, [isBusy]);

  const showIdeaPicker = ideas.length > 0 && !activeProject;
  const showProductionPack = Boolean(
    activeProject &&
      (activeProject.script_data ||
        activeProject.visual_prompts ||
        activeProject.distribution_data)
  );
  const showMissionControl = !showIdeaPicker && !showProductionPack;

  return (
    <div className="flex min-h-screen flex-col">
      <CityHeader
        storageMode={storageMode}
        projectCount={projects.length}
        hasGeminiKey={hasGeminiKey}
        onOpenArchive={() => setArchiveOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onResetHome={handleResetHome}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Studio Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/75 p-2">
          <button
            type="button"
            id="mode-one-click-btn"
            onClick={() => setStudioMode('one_click')}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:flex-none sm:text-sm cursor-pointer ${
              studioMode === 'one_click'
                ? 'bg-gradient-to-l from-cyan-400 to-emerald-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-zinc-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span>סטודיו קליק אחד (וידאו 9:16 מוכן להורדה)</span>
          </button>

          <button
            type="button"
            id="mode-multi-agent-btn"
            onClick={() => setStudioMode('multi_agent')}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:flex-none sm:text-sm cursor-pointer ${
              studioMode === 'multi_agent'
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-zinc-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4 text-purple-300" />
            <span>מסלול 4 הסוכנים המלא (Gemini)</span>
          </button>
        </div>

        {studioMode === 'one_click' ? (
          <OneClickShortStudio />
        ) : (
          <>
            {/* Top Hero: Interactive City Map */}
            <CityMap
              statuses={agentStatuses}
              errorAgent={errorAgent}
              errorMessage={errorMessage}
              onRetryAgent={handleRetryAgent}
              onOpenSettings={() => setSettingsOpen(true)}
            />

            {/* Compact Live City Log */}
            <LiveCityLog
              logs={logs}
              onClear={() =>
                setLogs([
                  {
                    id: createUuid(),
                    agent: 'system',
                    message: 'היומן נוקה. העיר ממשיכה לפעול כרגיל.',
                    level: 'info',
                    timestamp: formatNowTime(),
                  },
                ])
              }
            />

            {/* Active Workspace Stage */}
            {showMissionControl && (
              <MissionControl
                topic={topic}
                style={style}
                isBusy={isBusy}
                hasGeminiKey={hasGeminiKey}
                previousProjectCount={previousTitles.length}
                onTopicChange={setTopic}
                onStyleChange={setStyle}
                onLaunch={runTrendHunter}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

            {showIdeaPicker && (
              <IdeaPicker
                ideas={ideas}
                selectedIdeaId={selectedIdeaId}
                isBusy={isBusy}
                onSelect={(idea) => setSelectedIdeaId(idea.id)}
                onApprove={handleApproveIdea}
                onRegenerate={runTrendHunter}
              />
            )}

            {showProductionPack && activeProject && (
              <ProductionPack
                project={activeProject}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onStatusChange={(nextStatus) =>
                  handleStatusChange(activeProject.id, nextStatus)
                }
                onNewProject={handleResetHome}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-auto border-t border-white/6 py-4 text-center text-[11px] text-zinc-500">
        עיר הסוכנים GLOBAL · ממשק עברי (RTL) + פלט אנגלי בינלאומי עבור{' '}
        <span dir="ltr" className="inline-block">
          YouTube Shorts, Reels &amp; TikTok
        </span>{' '}
        · מופעל על ידי <span dir="ltr" className="inline-block">Gemini 2.5 Flash</span>
      </footer>

      <ArchiveDrawer
        open={archiveOpen}
        projects={projects}
        storageMode={storageMode}
        activeProjectId={activeProject?.id ?? null}
        onClose={() => setArchiveOpen(false)}
        onOpenProject={handleOpenProject}
        onUpdateStatus={handleStatusChange}
        onDeleteProject={handleDeleteProject}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        serverConfig={serverConfig}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md ${
            toast.tone === 'success'
              ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-100'
              : 'border-cyan-400/40 bg-slate-900/95 text-cyan-100'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          ) : (
            <Info className="h-4 w-4 text-cyan-300" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="סגור התראה"
            className="mr-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
