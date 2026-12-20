import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ProjectStatus,
  StorageMode,
  StudioSettings,
  VideoProject,
  VideoStyle,
} from '@/types/agent-city';

const SETTINGS_KEY = 'agent_city_global_settings_v1';
const PROJECTS_KEY = 'agent_city_global_projects_v1';

const DEFAULT_STYLE: VideoStyle = 'ויזואלי / לופים ופיזיקה (Visual-First)';

const VALID_STYLES: VideoStyle[] = [
  'ויזואלי / לופים ופיזיקה (Visual-First)',
  'אשליות אופטיות ואתגרי עין',
  'הומוריסטי / כוחות על',
  'עובדות מפתיעות',
  'סיפור מותח',
];

const DEFAULT_SETTINGS: StudioSettings = {
  geminiApiKey: '',
  supabaseUrl: '',
  supabaseAnonKey: '',
};

const SELECT_COLUMNS =
  'id, topic, style, status, selected_idea, script_data, visual_prompts, distribution_data, created_at';

let cachedClientKey = '';
let cachedClient: SupabaseClient | null = null;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function loadStudioSettings(): StudioSettings {
  if (!isBrowser()) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey.trim() : '',
      supabaseUrl: typeof parsed.supabaseUrl === 'string' ? parsed.supabaseUrl.trim() : '',
      supabaseAnonKey:
        typeof parsed.supabaseAnonKey === 'string' ? parsed.supabaseAnonKey.trim() : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        geminiApiKey: settings.geminiApiKey.trim(),
        supabaseUrl: settings.supabaseUrl.trim(),
        supabaseAnonKey: settings.supabaseAnonKey.trim(),
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resolveSupabaseConfig(settings?: StudioSettings): {
  url: string;
  anonKey: string;
  source: 'settings' | 'env' | 'none';
} {
  const customUrl = settings?.supabaseUrl?.trim() ?? '';
  const customKey = settings?.supabaseAnonKey?.trim() ?? '';
  if (customUrl && customKey) {
    return { url: customUrl, anonKey: customKey, source: 'settings' };
  }

  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  return { url: '', anonKey: '', source: 'none' };
}

function getSupabaseClient(settings?: StudioSettings): SupabaseClient | null {
  const { url, anonKey } = resolveSupabaseConfig(settings);
  if (!url || !anonKey) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
  } catch {
    return null;
  }

  const cacheKey = `${url}|${anonKey}`;
  if (cachedClient && cachedClientKey === cacheKey) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedClientKey = cacheKey;
  return cachedClient;
}

function readLocalProjects(): VideoProject[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => normalizeProjectRow(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

function writeLocalProjects(projects: VideoProject[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function upsertLocalProject(project: VideoProject): VideoProject[] {
  const existing = readLocalProjects();
  const idx = existing.findIndex((p) => p.id === project.id);
  const next =
    idx >= 0
      ? existing.map((p) => (p.id === project.id ? project : p))
      : [project, ...existing];
  next.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  writeLocalProjects(next);
  return next;
}

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

function normalizeProjectRow(row: Record<string, unknown>): VideoProject {
  const rawStatus = row.status;
  const status: ProjectStatus =
    rawStatus === 'רעיון' || rawStatus === 'בהפקה' || rawStatus === 'פורסם'
      ? rawStatus
      : 'רעיון';

  const rawStyle = row.style;
  const style: VideoStyle = VALID_STYLES.includes(rawStyle as VideoStyle)
    ? (rawStyle as VideoStyle)
    : DEFAULT_STYLE;

  return {
    id: String(row.id ?? createUuid()),
    topic: String(row.topic ?? ''),
    style,
    status,
    selected_idea: (row.selected_idea as VideoProject['selected_idea']) ?? null,
    script_data: (row.script_data as VideoProject['script_data']) ?? null,
    visual_prompts: (row.visual_prompts as VideoProject['visual_prompts']) ?? null,
    distribution_data: (row.distribution_data as VideoProject['distribution_data']) ?? null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export interface LoadProjectsResult {
  projects: VideoProject[];
  mode: StorageMode;
  fallbackReason?: string;
}

export async function loadProjects(settings?: StudioSettings): Promise<LoadProjectsResult> {
  const client = getSupabaseClient(settings);
  if (!client) {
    return {
      projects: readLocalProjects(),
      mode: 'local',
    };
  }

  try {
    const { data, error } = await client
      .from('videos')
      .select(SELECT_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        projects: readLocalProjects(),
        mode: 'local',
        fallbackReason: `שגיאה בקריאה מ-Supabase (${error.message}). האפליקציה פועלת כרגע במצב מקומי.`,
      };
    }

    const projects = (data ?? []).map((row) =>
      normalizeProjectRow(row as Record<string, unknown>)
    );
    writeLocalProjects(projects);
    return { projects, mode: 'supabase' };
  } catch {
    return {
      projects: readLocalProjects(),
      mode: 'local',
      fallbackReason: 'לא ניתן להתחבר ל-Supabase כרגע. האפליקציה עברה למצב מקומי.',
    };
  }
}

export interface SaveProjectResult {
  project: VideoProject;
  mode: StorageMode;
  fallbackReason?: string;
}

export async function saveProject(
  project: VideoProject,
  settings?: StudioSettings
): Promise<SaveProjectResult> {
  upsertLocalProject(project);

  const client = getSupabaseClient(settings);
  if (!client) {
    return { project, mode: 'local' };
  }

  try {
    const payload = {
      id: project.id,
      topic: project.topic,
      style: project.style,
      status: project.status,
      selected_idea: project.selected_idea,
      script_data: project.script_data,
      visual_prompts: project.visual_prompts,
      distribution_data: project.distribution_data,
      created_at: project.created_at,
    };

    const { data, error } = await client
      .from('videos')
      .upsert(payload, { onConflict: 'id' })
      .select(SELECT_COLUMNS)
      .single();

    if (error || !data) {
      return {
        project,
        mode: 'local',
        fallbackReason: error
          ? `שמירה ל-Supabase נכשלה (${error.message}). הפרויקט נשמר מקומית בדפדפן.`
          : 'הפרויקט נשמר מקומית בדפדפן.',
      };
    }

    const saved = normalizeProjectRow(data as Record<string, unknown>);
    upsertLocalProject(saved);
    return { project: saved, mode: 'supabase' };
  } catch {
    return {
      project,
      mode: 'local',
      fallbackReason: 'שמירה ל-Supabase נכשלה. הפרויקט נשמר מקומית בדפדפן.',
    };
  }
}

export async function updateProjectStatus(
  id: string,
  status: ProjectStatus,
  settings?: StudioSettings
): Promise<{ mode: StorageMode; fallbackReason?: string }> {
  const existing = readLocalProjects();
  writeLocalProjects(existing.map((p) => (p.id === id ? { ...p, status } : p)));

  const client = getSupabaseClient(settings);
  if (!client) return { mode: 'local' };

  try {
    const { error } = await client.from('videos').update({ status }).eq('id', id);
    if (error) {
      return {
        mode: 'local',
        fallbackReason: `עדכון הסטטוס ב-Supabase נכשל (${error.message}). עודכן מקומית.`,
      };
    }
    return { mode: 'supabase' };
  } catch {
    return {
      mode: 'local',
      fallbackReason: 'עדכון הסטטוס ב-Supabase נכשל. עודכן מקומית.',
    };
  }
}

export async function deleteProject(
  id: string,
  settings?: StudioSettings
): Promise<{ mode: StorageMode; fallbackReason?: string }> {
  const existing = readLocalProjects();
  writeLocalProjects(existing.filter((p) => p.id !== id));

  const client = getSupabaseClient(settings);
  if (!client) return { mode: 'local' };

  try {
    const { error } = await client.from('videos').delete().eq('id', id);
    if (error) {
      return {
        mode: 'local',
        fallbackReason: `מחיקה מ-Supabase נכשלה (${error.message}). הוסר מקומית.`,
      };
    }
    return { mode: 'supabase' };
  } catch {
    return {
      mode: 'local',
      fallbackReason: 'מחיקה מ-Supabase נכשלה. הוסר מקומית.',
    };
  }
}

export async function testSupabaseConnection(
  url: string,
  anonKey: string
): Promise<{ ok: boolean; message: string }> {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  if (!cleanUrl || !cleanKey) {
    return { ok: false, message: 'יש להזין גם Supabase URL וגם Anon Key.' };
  }

  try {
    const parsed = new URL(cleanUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, message: 'כתובת ה-URL חייבת להתחיל ב-https://.' };
    }
  } catch {
    return { ok: false, message: 'פורמט ה-URL אינו תקין.' };
  }

  try {
    const client = createClient(cleanUrl, cleanKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.from('videos').select('id, style').limit(1);
    if (error) {
      return {
        ok: false,
        message: `החיבור נכשל: ${error.message}. ודאו שהרצתם את supabase-schema.sql ב-SQL Editor.`,
      };
    }
    return { ok: true, message: 'החיבור לטבלת videos ב-Supabase הצליח!' };
  } catch {
    return { ok: false, message: 'לא ניתן להגיע לשרת Supabase. בדקו את הכתובת והמפתח.' };
  }
}
