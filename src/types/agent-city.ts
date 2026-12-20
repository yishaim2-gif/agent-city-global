export type AgentId =
  | 'trend_hunter'
  | 'scriptwriter'
  | 'visual_director'
  | 'distribution_manager';

export type AgentStatus =
  | 'idle'
  | 'working'
  | 'awaiting_approval'
  | 'completed'
  | 'error';

export type ProjectStatus = 'רעיון' | 'בהפקה' | 'פורסם';

export type VideoStyle =
  | 'ויזואלי / לופים ופיזיקה (Visual-First)'
  | 'אשליות אופטיות ואתגרי עין'
  | 'הומוריסטי / כוחות על'
  | 'עובדות מפתיעות'
  | 'סיפור מותח';

export type StorageMode = 'supabase' | 'local';

export type ProductionTab = 'script' | 'prompts' | 'distribution';

export interface TrendIdea {
  id: number;
  titleEnglish: string;
  hookEnglish: string;
  summaryHebrew: string;
  loopMechanicEnglish: string;
  viralScore: number;
}

export interface TrendHunterOutput {
  ideas: TrendIdea[];
}

export interface ScriptScene {
  sceneNumber: number;
  durationSec: number;
  visualEnglish: string;
  narrationEnglish: string;
  onScreenTextEnglish: string;
}

export interface ScriptwriterOutput {
  totalDurationSec: number;
  fullNarrationEnglish: string;
  loopConnectionNoteHebrew: string;
  scenes: ScriptScene[];
}

export interface ScenePrompt {
  sceneNumber: number;
  veoPromptEnglish: string;
  directorNoteHebrew: string;
}

export interface VisualDirectorOutput {
  characterAndStyleBibleEnglish: string;
  visualStyle: string;
  scenePrompts: ScenePrompt[];
}

export interface DistributionOutput {
  titlesEnglish: string[];
  descriptionEnglish: string;
  hashtagsEnglish: string[];
  pinnedCommentCTAEnglish: string;
  thumbnailPromptEnglish: string;
  strategyTipHebrew: string;
}

export interface VideoProject {
  id: string;
  topic: string;
  style: VideoStyle;
  status: ProjectStatus;
  selected_idea: TrendIdea | null;
  script_data: ScriptwriterOutput | null;
  visual_prompts: VisualDirectorOutput | null;
  distribution_data: DistributionOutput | null;
  created_at: string;
}

export interface CityLogEntry {
  id: string;
  agent: AgentId | 'system';
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface StudioSettings {
  geminiApiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface AgentStatusMap {
  trend_hunter: AgentStatus;
  scriptwriter: AgentStatus;
  visual_director: AgentStatus;
  distribution_manager: AgentStatus;
}

export interface ServerConfigStatus {
  hasServerGeminiKey: boolean;
  hasServerSupabase: boolean;
}

export type AgentApiRequest =
  | {
      agent: 'trend_hunter';
      topic: string;
      style: VideoStyle;
      previousTitles: string[];
    }
  | {
      agent: 'scriptwriter';
      topic: string;
      style: VideoStyle;
      selectedIdea: TrendIdea;
    }
  | {
      agent: 'visual_director';
      topic: string;
      style: VideoStyle;
      selectedIdea: TrendIdea;
      scriptData: ScriptwriterOutput;
    }
  | {
      agent: 'distribution_manager';
      topic: string;
      style: VideoStyle;
      selectedIdea: TrendIdea;
      scriptData: ScriptwriterOutput;
      visualPrompts: VisualDirectorOutput;
    };
