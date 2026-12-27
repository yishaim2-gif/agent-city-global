'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Gauge,
  History,
  ImageDown,
  ImagePlus,
  Images,
  ListChecks,
  Loader2,
  Mic,
  Music,
  PackageCheck,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  analyzeRetentionScore,
  autoOptimizeShort,
  buildImageFingerprint,
  buildSmartFallbackShort,
  buildSrtSubtitles,
  classifyImageQuality,
  findDuplicateSceneNumbers,
  generateOneClickShort,
  getCategoryRpmTier,
  getRandomPreset,
  ONE_CLICK_PRESETS,
  recalculateShortData,
  SCENE_ICON_OPTIONS,
  sharpenShortHook,
  strengthenShortLoop,
  tightenShortPacing,
  VIRAL_CATEGORIES,
  type OneClickShortData,
  type SceneIconType,
  type ShortScene,
  type ViralCategory,
} from '@/lib/one-click-short';
import {
  deleteRecentShort,
  loadRecentShorts,
  toggleRecentPlatform,
  upsertRecentShort,
  type SavedShortEntry,
} from '@/lib/recent-shorts';
import {
  CANVAS_H,
  CANVAS_W,
  CAPTION_SIZE_OPTIONS,
  CAPTION_STYLES,
  CAPTION_Y_POS_OPTIONS,
  COLOR_GRADE_OPTIONS,
  createSceneVisualState,
  drawShortFrame,
  drawThumbnailFrame,
  type CaptionSizeId,
  type CaptionStyleId,
  type CaptionYPosId,
  type ColorGradeId,
  type RenderMediaOptions,
  type SceneVisualState,
  type ThumbnailVariant,
} from '@/lib/short-canvas-renderer';
import {
  MUSIC_MOODS,
  NARRATION_SPEEDS,
  startStudioAudioMix,
  type ActiveMixSession,
  type MusicMoodId,
  type NarrationSpeed,
} from '@/lib/studio-audio-mixer';
import { loadStudioSettings } from '@/lib/storage';
import { CopyButton } from './CopyButton';
import { ShortsSafeZoneOverlay } from './ShortsSafeZoneOverlay';

const VOICES = [
  {
    id: 'deep',
    label: 'Deep Viral Narrator (קול עמוק וויראלי)',
    sample: 'Stop scrolling. What you are about to see will change how you think.',
  },
  {
    id: 'energetic',
    label: 'Energetic Shorts Host (מנחה אנרגטי)',
    sample: 'Wait a second — did you just catch that? Watch this twice!',
  },
  {
    id: 'british',
    label: 'British Documentary (דוקומנטרי בריטי)',
    sample: 'For centuries, scientists struggled to explain this remarkable phenomenon.',
  },
  {
    id: 'calm',
    label: 'Calm Tech Explainer (הסבר טכנולוגי רגוע)',
    sample: 'Here is how modern AI predicts your next move in milliseconds.',
  },
] as const;

type VoiceId = (typeof VOICES)[number]['id'];

const VISUAL_STYLES = [
  {
    id: 'Cinematic Realism',
    label: 'Cinematic Realism',
    labelHe: 'ריאליזם קולנועי',
  },
  {
    id: '3D Unreal Render',
    label: '3D Unreal Render',
    labelHe: 'תלת-ממד Unreal',
  },
  {
    id: 'Dark Thriller Noir',
    label: 'Dark Thriller Noir',
    labelHe: 'מותחן נואר אפל',
  },
  {
    id: 'Sci-Fi Neon',
    label: 'Sci-Fi Neon',
    labelHe: 'מד״ב ניאון',
  },
  {
    id: 'Dramatic Documentary',
    label: 'Dramatic Documentary',
    labelHe: 'דוקומנטרי דרמטי',
  },
] as const;

type VisualStyleId = (typeof VISUAL_STYLES)[number]['id'];

interface ChannelPreset {
  id: string;
  name: string;
  badge: string;
  watermark: string;
  category: ViralCategory;
  visualStyle: VisualStyleId;
  captionStyle: CaptionStyleId;
  voice: VoiceId;
  musicMood: MusicMoodId;
  narrationSpeed: NarrationSpeed;
}

const CHANNEL_PRESETS: ChannelPreset[] = [
  {
    id: 'mindfacts',
    name: 'MindFacts Daily',
    badge: 'Psychology · 1.1x',
    watermark: '@MindFactsDaily',
    category: 'Psychology Facts',
    visualStyle: 'Dark Thriller Noir',
    captionStyle: 'hormozi',
    voice: 'deep',
    musicMood: 'lofi',
    narrationSpeed: 1.1,
  },
  {
    id: 'spacetime',
    name: 'Space & Time Mysteries',
    badge: 'Space · 1.0x',
    watermark: '@SpaceTimeMysteries',
    category: 'Space Mysteries',
    visualStyle: 'Cinematic Realism',
    captionStyle: 'minimal',
    voice: 'british',
    musicMood: 'epic',
    narrationSpeed: 1.0,
  },
  {
    id: 'futureai',
    name: 'Future AI Secrets',
    badge: 'AI & Tech · 1.15x',
    watermark: '@FutureAISecrets',
    category: 'AI and Tech',
    visualStyle: 'Sci-Fi Neon',
    captionStyle: 'neon',
    voice: 'calm',
    musicMood: 'energy',
    narrationSpeed: 1.15,
  },
  {
    id: 'historyvault',
    name: 'Hidden History Vault',
    badge: 'History · 1.05x',
    watermark: '@HiddenHistoryVault',
    category: 'History Secrets',
    visualStyle: 'Dramatic Documentary',
    captionStyle: 'hormozi',
    voice: 'deep',
    musicMood: 'epic',
    narrationSpeed: 1.05,
  },
];

function normalizeVoicePersona(raw: string): VoiceId {
  if (raw === 'deep' || raw === 'energetic' || raw === 'british' || raw === 'calm') {
    return raw;
  }
  if (raw === 'jenny') return 'energetic';
  if (raw === 'guy') return 'british';
  if (raw === 'aria') return 'calm';
  return 'deep';
}

type StudioTabId = 'scenes' | 'audio' | 'style' | 'export';

interface ExportMeta {
  format: 'MP4' | 'WebM';
  codecLabel: string;
  resolution: string;
  sizeLabel: string;
  filename: string;
}

interface SystemCheckItem {
  id: 'image' | 'tts' | 'script' | 'codec';
  label: string;
  ok: boolean;
  detail: string;
}

type DailyQueueStatus = 'draft' | 'exported' | 'uploaded';

interface DailyQueueItem {
  id: string;
  createdAt: string;
  status: DailyQueueStatus;
  shortData: OneClickShortData;
}

const DAILY_QUEUE_STORAGE_KEY = 'agent_city_daily_queue_v1';
const UPLOAD_STREAK_STORAGE_KEY = 'agent_city_upload_streak_v1';
const WEEKLY_UPLOAD_GOAL = 7;

const QUEUE_STATUS_LABELS: Record<DailyQueueStatus, string> = {
  draft: 'טיוטה',
  exported: 'יוצא וידאו',
  uploaded: 'הועלה ליוטיוב',
};

const VIDEO_BITS_PER_SECOND = 8_000_000; // 8 Mbps crisp HD for YouTube Shorts
const AUDIO_BITS_PER_SECOND = 192_000; // 192 kbps clean narration audio

const MIME_PRIORITIES: Array<{ mime: string; format: 'MP4' | 'WebM'; label: string }> = [
  {
    mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    format: 'MP4',
    label: 'H.264 / AAC',
  },
  {
    mime: 'video/mp4;codecs=avc1.4d002a,mp4a.40.2',
    format: 'MP4',
    label: 'H.264 / AAC',
  },
  { mime: 'video/mp4', format: 'MP4', label: 'MP4' },
  {
    mime: 'video/webm;codecs=vp9,opus',
    format: 'WebM',
    label: 'VP9 / Opus',
  },
  {
    mime: 'video/webm;codecs=vp8,opus',
    format: 'WebM',
    label: 'VP8 / Opus',
  },
  { mime: 'video/webm', format: 'WebM', label: 'WebM' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimeMMSS(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function waitForCanvasFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Proceed cleanly if fonts API rejects
  }
}

export function OneClickShortStudio() {
  const [selectedCategory, setSelectedCategory] = useState<ViralCategory>(
    ONE_CLICK_PRESETS[0].category
  );
  const [topicInput, setTopicInput] = useState(ONE_CLICK_PRESETS[0].topicEnglish);
  const [voice, setVoice] = useState<VoiceId>('deep');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleId>('hormozi');
  const [musicMood, setMusicMood] = useState<MusicMoodId>('energy');
  const [narrationSpeed, setNarrationSpeed] = useState<NarrationSpeed>(1.1);
  const [musicVolume, setMusicVolume] = useState<number>(0.45);
  const [voiceVolume, setVoiceVolume] = useState<number>(1.0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [sfxVolume, setSfxVolume] = useState<number>(0.75);
  const [colorGrade, setColorGrade] = useState<ColorGradeId>('teal_orange');
  const [captionSize, setCaptionSize] = useState<CaptionSizeId>('standard');
  const [captionYPos, setCaptionYPos] = useState<CaptionYPosId>('lower_mid');
  const [showWaveform, setShowWaveform] = useState<boolean>(true);
  const [showLoopCta, setShowLoopCta] = useState<boolean>(true);
  const [seriesPart, setSeriesPart] = useState<'' | 'Part 1' | 'Part 2' | 'Part 3'>('');
  const [queueSearch, setQueueSearch] = useState<string>('');
  const [queueCategoryFilter, setQueueCategoryFilter] = useState<string>('ALL');
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<StudioTabId>('scenes');
  const [seoPlatform, setSeoPlatform] = useState<'youtube' | 'tiktok' | 'reels'>('youtube');

  const [channelWatermark, setChannelWatermark] = useState<string>('');
  const [showWatermark, setShowWatermark] = useState<boolean>(true);
  const [affiliateLink, setAffiliateLink] = useState<string>('');
  const [globalBgUrl, setGlobalBgUrl] = useState<string | null>(null);
  const [globalBgImage, setGlobalBgImage] = useState<HTMLImageElement | null>(null);
  const [sceneBgUrls, setSceneBgUrls] = useState<Record<number, string>>({});
  const [sceneBgImages, setSceneBgImages] = useState<Record<number, HTMLImageElement | null>>({});
  const [isDraggingBg, setIsDraggingBg] = useState<boolean>(false);

  const [shortData, setShortData] = useState<OneClickShortData>(() =>
    buildSmartFallbackShort(ONE_CLICK_PRESETS[0].topicEnglish, ONE_CLICK_PRESETS[0].category)
  );
  const [originalShortData, setOriginalShortData] = useState<OneClickShortData>(() =>
    buildSmartFallbackShort(ONE_CLICK_PRESETS[0].topicEnglish, ONE_CLICK_PRESETS[0].category)
  );
  const [editingSceneNumber, setEditingSceneNumber] = useState<number | null>(null);
  const [recentShorts, setRecentShorts] = useState<SavedShortEntry[]>([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportEtaSec, setExportEtaSec] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [lastExportMeta, setLastExportMeta] = useState<ExportMeta | null>(null);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [visualStyle, setVisualStyle] = useState<VisualStyleId>('Cinematic Realism');
  const [sceneImageSources, setSceneImageSources] = useState<Record<number, string>>({});
  const sceneImageFingerprintsRef = useRef<Record<number, string>>({});
  const [isRegeneratingAll, setIsRegeneratingAll] = useState(false);
  const [autoProduceStep, setAutoProduceStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [autoProduceLabel, setAutoProduceLabel] = useState<string | null>(null);
  const [isCheckingSystem, setIsCheckingSystem] = useState(false);
  const [systemChecks, setSystemChecks] = useState<SystemCheckItem[] | null>(null);
  const [dailyQueue, setDailyQueue] = useState<DailyQueueItem[]>([]);
  const [uploadStreak, setUploadStreak] = useState<{ count: number; lastDate: string | null }>({
    count: 0,
    lastDate: null,
  });
  const [activeQueueId, setActiveQueueId] = useState<string | null>(null);
  const [isPreparingQueue, setIsPreparingQueue] = useState(false);
  const [showUploadGuide, setShowUploadGuide] = useState(false);
  const [guideChecked, setGuideChecked] = useState<Record<number, boolean>>({});
  const [activeChannelPresetId, setActiveChannelPresetId] = useState<string | null>(null);
  const [previewingSceneNumber, setPreviewingSceneNumber] = useState<number | null>(null);
  const [editingPromptScene, setEditingPromptScene] = useState<number | null>(null);
  const [promptDraft, setPromptDraft] = useState<string>('');
  const [pickerSceneNumber, setPickerSceneNumber] = useState<number | null>(null);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerOptions, setPickerOptions] = useState<
    Array<{ id: string; url: string; source: string; label: string }>
  >([]);
  const [pickerApplyingId, setPickerApplyingId] = useState<string | null>(null);
  const [imageLoadStatus, setImageLoadStatus] = useState<string | null>(null);
  const [regeneratingScenes, setRegeneratingScenes] = useState<Record<number, boolean>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportedPreviewRef = useRef<HTMLDivElement | null>(null);
  const visualStateRef = useRef<SceneVisualState>(createSceneVisualState());
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);

  const ttsArrayBufferRef = useRef<ArrayBuffer | null>(null);
  const sceneTtsBuffersRef = useRef<Array<ArrayBuffer | null>>([]);
  const activeMixRef = useRef<ActiveMixSession | null>(null);
  const globalFileInputRef = useRef<HTMLInputElement | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  // Refs for clean export cancellation & Blob URL unmount cleanup
  const exportCancelledRef = useRef(false);
  const exportRecorderRef = useRef<MediaRecorder | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const exportMixRef = useRef<ActiveMixSession | null>(null);
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const testAudioUrlRef = useRef<string | null>(null);
  const exportedVideoUrlRef = useRef<string | null>(null);
  const globalBgUrlRef = useRef<string | null>(null);
  const sceneBgUrlsRef = useRef<Record<number, string>>({});

  useEffect(() => {
    globalBgUrlRef.current = globalBgUrl;
  }, [globalBgUrl]);

  useEffect(() => {
    sceneBgUrlsRef.current = sceneBgUrls;
  }, [sceneBgUrls]);

  useEffect(() => {
    exportedVideoUrlRef.current = exportedVideoUrl;
  }, [exportedVideoUrl]);

  // Revoke all lingering Blob URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (globalBgUrlRef.current) URL.revokeObjectURL(globalBgUrlRef.current);
      Object.values(sceneBgUrlsRef.current).forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
      if (testAudioUrlRef.current) URL.revokeObjectURL(testAudioUrlRef.current);
      if (exportedVideoUrlRef.current) URL.revokeObjectURL(exportedVideoUrlRef.current);
      if (testAudioRef.current) {
        testAudioRef.current.pause();
        testAudioRef.current = null;
      }
    };
  }, []);

  const draftHydratedRef = useRef(false);

  useEffect(() => {
    setRecentShorts(loadRecentShorts());
    try {
      const rawQueue = window.localStorage.getItem(DAILY_QUEUE_STORAGE_KEY);
      if (rawQueue) {
        const parsed = JSON.parse(rawQueue);
        if (Array.isArray(parsed)) {
          setDailyQueue(parsed as DailyQueueItem[]);
        }
      }
    } catch {
      // Ignore malformed local queue
    }
    try {
      const rawStreak = window.localStorage.getItem(UPLOAD_STREAK_STORAGE_KEY);
      if (rawStreak) {
        const parsed = JSON.parse(rawStreak) as { count?: number; lastDate?: string | null };
        if (typeof parsed.count === 'number' && parsed.count >= 0) {
          setUploadStreak({
            count: parsed.count,
            lastDate: typeof parsed.lastDate === 'string' ? parsed.lastDate : null,
          });
        }
      }
    } catch {
      // Ignore malformed streak data
    }
    try {
      const savedWm = window.localStorage.getItem('agent_city_channel_watermark_v1');
      if (savedWm) setChannelWatermark(savedWm);
      const savedShowWm = window.localStorage.getItem('agent_city_show_watermark_v1');
      if (savedShowWm === '0' || savedShowWm === 'false') setShowWatermark(false);
      const savedAff = window.localStorage.getItem('agent_city_affiliate_link_v1');
      if (savedAff) setAffiliateLink(savedAff);
    } catch {
      // Ignore storage access errors
    }
    try {
      const rawDraft = window.localStorage.getItem('agent_city_active_draft_v1');
      if (rawDraft) {
        const d = JSON.parse(rawDraft) as {
          topicInput?: string;
          selectedCategory?: ViralCategory;
          shortData?: OneClickShortData;
          originalShortData?: OneClickShortData;
          voice?: string;
          captionStyle?: CaptionStyleId;
          visualStyle?: VisualStyleId;
          musicMood?: MusicMoodId;
          narrationSpeed?: NarrationSpeed;
          musicVolume?: number;
          voiceVolume?: number;
          sfxEnabled?: boolean;
          captionSize?: CaptionSizeId;
          captionYPos?: CaptionYPosId;
          activeChannelPresetId?: string | null;
        };
        if (d.shortData && Array.isArray(d.shortData.scenes) && d.shortData.scenes.length > 0) {
          setShortData(d.shortData);
          setOriginalShortData(d.originalShortData ?? d.shortData);
          if (typeof d.topicInput === 'string') setTopicInput(d.topicInput);
          if (d.selectedCategory) setSelectedCategory(d.selectedCategory);
          if (d.voice) setVoice(normalizeVoicePersona(d.voice));
          if (d.captionStyle) setCaptionStyle(d.captionStyle);
          if (d.captionSize) setCaptionSize(d.captionSize);
          if (d.captionYPos) setCaptionYPos(d.captionYPos);
          if (d.visualStyle) setVisualStyle(d.visualStyle);
          if (d.musicMood) setMusicMood(d.musicMood);
          if (typeof d.narrationSpeed === 'number') setNarrationSpeed(d.narrationSpeed);
          if (typeof d.musicVolume === 'number') setMusicVolume(d.musicVolume);
          if (typeof d.voiceVolume === 'number') setVoiceVolume(d.voiceVolume);
          if (typeof d.sfxEnabled === 'boolean') setSfxEnabled(d.sfxEnabled);
          if (d.activeChannelPresetId !== undefined) {
            setActiveChannelPresetId(d.activeChannelPresetId);
          }
          setExportStatus('טיוטה אחרונה שוחזרה אוטומטית מהדפדפן.');
        }
      }
    } catch {
      // Ignore malformed draft
    } finally {
      draftHydratedRef.current = true;
    }
  }, []);

  // Auto-save active working draft with 800ms debounce so page refresh never loses work
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          'agent_city_active_draft_v1',
          JSON.stringify({
            topicInput,
            selectedCategory,
            shortData,
            originalShortData,
            voice,
            captionStyle,
            captionSize,
            captionYPos,
            visualStyle,
            musicMood,
            narrationSpeed,
            musicVolume,
            voiceVolume,
            sfxEnabled,
            activeChannelPresetId,
            savedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    activeChannelPresetId,
    captionSize,
    captionStyle,
    captionYPos,
    musicMood,
    musicVolume,
    narrationSpeed,
    originalShortData,
    selectedCategory,
    sfxEnabled,
    shortData,
    topicInput,
    visualStyle,
    voice,
    voiceVolume,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem('agent_city_channel_watermark_v1', channelWatermark);
    } catch {
      // Ignore storage access errors
    }
  }, [channelWatermark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'agent_city_show_watermark_v1',
        showWatermark ? '1' : '0'
      );
    } catch {
      // Ignore storage access errors
    }
  }, [showWatermark]);

  useEffect(() => {
    try {
      window.localStorage.setItem('agent_city_affiliate_link_v1', affiliateLink);
    } catch {
      // Ignore storage access errors
    }
  }, [affiliateLink]);

  const loadImageFromFile = useCallback(
    (file: File, onLoaded: (url: string, img: HTMLImageElement) => void) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => onLoaded(url, img);
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    },
    []
  );

  const handleGlobalImageUpload = useCallback(
    (file: File) => {
      loadImageFromFile(file, (url, img) => {
        setGlobalBgUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setGlobalBgImage(img);
      });
    },
    [loadImageFromFile]
  );

  const handleClearGlobalBg = useCallback(() => {
    setGlobalBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setGlobalBgImage(null);
  }, []);

  const handleSceneImageUpload = useCallback(
    (sceneNumber: number, file: File) => {
      const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (!allowedTypes.has(file.type)) {
        setImageLoadStatus('פורמט לא נתמך — יש להעלות קובץ JPG, PNG או WebP בלבד.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          setSceneBgUrls((prev) => {
            const old = prev[sceneNumber];
            if (old && old.startsWith('blob:')) URL.revokeObjectURL(old);
            return { ...prev, [sceneNumber]: dataUrl };
          });
          setSceneBgImages((prev) => ({ ...prev, [sceneNumber]: img }));
          setSceneImageSources((prev) => ({ ...prev, [sceneNumber]: 'Custom Photo' }));
          sceneImageFingerprintsRef.current[sceneNumber] = `custom-${sceneNumber}-${file.name}-${file.size}`;
          setImageLoadStatus(`הועלתה תמונה מקומית לסצנה ${sceneNumber} (Custom Photo)`);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    []
  );

  const handleClearSceneBg = useCallback((sceneNumber: number) => {
    setSceneBgUrls((prev) => {
      if (prev[sceneNumber]) URL.revokeObjectURL(prev[sceneNumber]);
      const next = { ...prev };
      delete next[sceneNumber];
      return next;
    });
    setSceneBgImages((prev) => {
      const next = { ...prev };
      delete next[sceneNumber];
      return next;
    });
  }, []);

  const renderMediaOptions = useMemo<RenderMediaOptions>(
    () => ({
      globalBgImage,
      sceneBgImages,
      channelWatermark,
      showWatermark,
      showWaveform,
      showLoopCta,
      seriesPart,
      colorGrade,
      captionSize,
      captionYPos,
    }),
    [
      globalBgImage,
      sceneBgImages,
      channelWatermark,
      showWatermark,
      showWaveform,
      showLoopCta,
      seriesPart,
      colorGrade,
      captionSize,
      captionYPos,
    ]
  );

  const effectiveDurationSec = useMemo(
    () => Number((shortData.totalDurationSec / narrationSpeed).toFixed(2)),
    [shortData.totalDurationSec, narrationSpeed]
  );

  const retention = useMemo(
    () => analyzeRetentionScore(shortData, narrationSpeed),
    [shortData, narrationSpeed]
  );

  const categoryPresets = useMemo(
    () => ONE_CLICK_PRESETS.filter((p) => p.category === selectedCategory),
    [selectedCategory]
  );

  const stopAllAudio = useCallback(() => {
    if (activeMixRef.current) {
      activeMixRef.current.stop();
      activeMixRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const fetchSingleSceneImage = useCallback(
    async (
      scene: ShortScene,
      category: ViralCategory,
      seed?: string,
      overrideStyle?: VisualStyleId,
      overridePrompt?: string,
      batchId?: string
    ): Promise<HTMLImageElement | null> => {
      const prompt =
        overridePrompt?.trim() ||
        scene.visualPrompt?.trim() ||
        `${scene.text}, cinematic photo, no text`;
      const searchQuery = overridePrompt?.trim() ? '' : (scene.imageSearchQuery?.trim() || '');
      const effectiveStyle = overrideStyle ?? visualStyle;
      const effectiveSeed = seed ?? `${Date.now()}-${scene.sceneNumber}`;
      const params = new URLSearchParams({
        prompt,
        category,
        style: effectiveStyle,
        seed: effectiveSeed,
      });
      if (searchQuery) params.set('searchQuery', searchQuery);
      if (batchId) params.set('batchId', batchId);
      try {
        const res = await fetch(`/api/scene-image?${params.toString()}`);
        if (!res.ok) return null;
        const sourceHeader = res.headers.get('X-Image-Source') || 'Photo';
        const sourceUrlHeader =
          res.headers.get('X-Image-Url') || res.headers.get('X-Image-Filename');
        const cacheHeader = res.headers.get('X-Image-Cache');
        const blob = await res.blob();
        if (!blob.type.startsWith('image/') || blob.size < 4000) return null;

        sceneImageFingerprintsRef.current[scene.sceneNumber] = buildImageFingerprint(
          blob.size,
          sourceUrlHeader,
          sourceHeader
        );

        const url = URL.createObjectURL(blob);
        const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(null);
          };
          img.src = url;
        });

        if (!loaded) return null;

        setSceneBgUrls((prev) => {
          if (prev[scene.sceneNumber]) URL.revokeObjectURL(prev[scene.sceneNumber]);
          return { ...prev, [scene.sceneNumber]: url };
        });
        setSceneBgImages((prev) => ({ ...prev, [scene.sceneNumber]: loaded }));
        setSceneImageSources((prev) => ({
          ...prev,
          [scene.sceneNumber]: cacheHeader === 'HIT' ? `${sourceHeader} (Cache)` : sourceHeader,
        }));
        return loaded;
      } catch {
        return null;
      }
    },
    [visualStyle]
  );

  const fetchAllSceneImages = useCallback(
    async (
      data: OneClickShortData,
      overrideStyle?: VisualStyleId
    ): Promise<Record<number, HTMLImageElement | null>> => {
      const total = data.scenes.length;
      if (total === 0) return {};
      let done = 0;
      const loadedMap: Record<number, HTMLImageElement | null> = {};
      sceneImageFingerprintsRef.current = {};
      const styleToUse = overrideStyle ?? visualStyle;
      setImageLoadStatus(`טוען תמונות לסצנות 0 מתוך ${total} (${styleToUse})...`);
      const batchSeed = `${Date.now()}-${Math.floor(Math.random() * 9999)}`;

      await Promise.all(
        data.scenes.map(async (scene) => {
          const img = await fetchSingleSceneImage(
            scene,
            data.category,
            `${batchSeed}-${scene.sceneNumber}`,
            styleToUse,
            undefined,
            batchSeed
          );
          if (img) {
            loadedMap[scene.sceneNumber] = img;
          }
          done += 1;
          setImageLoadStatus(`טוען תמונות לסצנות ${done} מתוך ${total}...`);
        })
      );

      // Duplicate Image Guard: automatically detect & replace duplicate scenes with a fresh seed
      const duplicateScenes = findDuplicateSceneNumbers(sceneImageFingerprintsRef.current);
      if (duplicateScenes.length > 0) {
        setImageLoadStatus(
          `זוהו ${duplicateScenes.length} תמונות כפולות — מחליף אוטומטית ב-seed חדש...`
        );
        await Promise.all(
          duplicateScenes.map(async (dupSceneNum) => {
            const scene = data.scenes.find((s) => s.sceneNumber === dupSceneNum);
            if (!scene) return;
            const retrySeed = `dupfix-${Date.now()}-${dupSceneNum}-${Math.floor(Math.random() * 99999)}`;
            const retryImg = await fetchSingleSceneImage(
              scene,
              data.category,
              retrySeed,
              styleToUse,
              undefined,
              retrySeed
            );
            if (retryImg) {
              loadedMap[dupSceneNum] = retryImg;
            }
          })
        );
        setImageLoadStatus(
          `כל ${total} התמונות מוכנות (${duplicateScenes.length} כפילויות הוחלפו אוטומטית)`
        );
      } else {
        setImageLoadStatus(`כל ${total} התמונות מוכנות (${styleToUse})`);
      }

      return loadedMap;
    },
    [fetchSingleSceneImage, visualStyle]
  );

  const handleRegenerateSceneImage = useCallback(
    async (sceneNumber: number, overridePrompt?: string) => {
      const scene = shortData.scenes.find((s) => s.sceneNumber === sceneNumber);
      if (!scene) return;
      setRegeneratingScenes((prev) => ({ ...prev, [sceneNumber]: true }));
      const ok = await fetchSingleSceneImage(
        scene,
        shortData.category,
        `${Date.now()}-${Math.floor(Math.random() * 99999)}`,
        visualStyle,
        overridePrompt
      );
      setRegeneratingScenes((prev) => ({ ...prev, [sceneNumber]: false }));
      if (ok) {
        setImageLoadStatus(`תמונת סצנה ${sceneNumber} הוחלפה בהצלחה`);
      } else {
        setImageLoadStatus(`לא ניתן להחליף את תמונת סצנה ${sceneNumber} כרגע`);
      }
    },
    [fetchSingleSceneImage, shortData.category, shortData.scenes, visualStyle]
  );

  const handleRegenerateAllImages = useCallback(
    async (overrideStyle?: VisualStyleId) => {
      setIsRegeneratingAll(true);
      await fetchAllSceneImages(shortData, overrideStyle ?? visualStyle);
      setIsRegeneratingAll(false);
    },
    [fetchAllSceneImages, shortData, visualStyle]
  );

  const handleRefreshWeakImages = useCallback(async () => {
    const weakScenes = shortData.scenes.filter((scene) => {
      const src = (sceneImageSources[scene.sceneNumber] || '').toLowerCase();
      return !src || src.includes('picsum');
    });

    if (weakScenes.length === 0) {
      setImageLoadStatus('כל 5 התמונות כבר ממקורות רלוונטיים איכותיים (ללא Picsum)!');
      return;
    }

    setImageLoadStatus(`מרענן ${weakScenes.length} תמונות חלשות/גיבוי...`);
    const refreshBatchId = `refresh-${Date.now()}`;
    await Promise.all(
      weakScenes.map(async (scene) => {
        setRegeneratingScenes((prev) => ({ ...prev, [scene.sceneNumber]: true }));
        await fetchSingleSceneImage(
          scene,
          shortData.category,
          `${refreshBatchId}-${scene.sceneNumber}-${Math.floor(Math.random() * 9999)}`,
          visualStyle,
          undefined,
          refreshBatchId
        );
        setRegeneratingScenes((prev) => ({ ...prev, [scene.sceneNumber]: false }));
      })
    );
    setImageLoadStatus(`רענון ${weakScenes.length} תמונות חלשות הושלם!`);
  }, [fetchSingleSceneImage, sceneImageSources, shortData.category, shortData.scenes, visualStyle]);

  const handleSaveScenePrompt = useCallback(
    async (sceneNumber: number, regenerateNow: boolean) => {
      const cleaned = promptDraft.trim();
      if (!cleaned) return;
      setShortData((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.sceneNumber === sceneNumber ? { ...s, visualPrompt: cleaned } : s
        ),
      }));
      setEditingPromptScene(null);
      if (regenerateNow) {
        await handleRegenerateSceneImage(sceneNumber, cleaned);
      }
    },
    [handleRegenerateSceneImage, promptDraft]
  );

  const handleOpenImagePicker = useCallback(
    async (scene: ShortScene) => {
      setPickerSceneNumber(scene.sceneNumber);
      setPickerLoading(true);
      setPickerOptions([]);
      const prompt = scene.visualPrompt?.trim() || `${scene.text}, cinematic photo, no text`;
      try {
        const res = await fetch(
          `/api/scene-image-options?prompt=${encodeURIComponent(prompt)}&category=${encodeURIComponent(
            shortData.category
          )}&style=${encodeURIComponent(visualStyle)}&seed=${Date.now()}-${scene.sceneNumber}`
        );
        if (!res.ok) {
          setImageLoadStatus('לא ניתן לטעון 4 חלופות תמונה כרגע.');
          setPickerLoading(false);
          return;
        }
        const json = (await res.json()) as {
          options?: Array<{ id: string; url: string; source: string; label: string }>;
        };
        setPickerOptions(Array.isArray(json.options) ? json.options : []);
      } catch {
        setImageLoadStatus('שגיאה בטעינת אפשרויות תמונה.');
      } finally {
        setPickerLoading(false);
      }
    },
    [shortData.category, visualStyle]
  );

  const handleSelectImageCandidate = useCallback(
    async (candidate: { id: string; url: string; source: string; label: string }) => {
      if (pickerSceneNumber === null) return;
      const targetScene = pickerSceneNumber;
      setPickerApplyingId(candidate.id);
      try {
        const res = await fetch(candidate.url);
        if (!res.ok) {
          setImageLoadStatus('לא ניתן לטעון את התמונה שנבחרה. נסו חלופה אחרת.');
          return;
        }
        const resolvedSource = res.headers.get('X-Image-Source') || candidate.source;
        const blob = await res.blob();
        if (!blob.type.startsWith('image/') || blob.size < 4000) {
          setImageLoadStatus('התמונה שנבחרה אינה תקינה. נסו חלופה אחרת.');
          return;
        }
        const objUrl = URL.createObjectURL(blob);
        const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            resolve(null);
          };
          img.src = objUrl;
        });
        if (!loaded) {
          setImageLoadStatus('שגיאה בפענוח התמונה. נסו חלופה אחרת.');
          return;
        }

        setSceneBgUrls((prev) => {
          if (prev[targetScene]) URL.revokeObjectURL(prev[targetScene]);
          return { ...prev, [targetScene]: objUrl };
        });
        setSceneBgImages((prev) => ({ ...prev, [targetScene]: loaded }));
        setSceneImageSources((prev) => ({ ...prev, [targetScene]: resolvedSource }));
        // Jump preview canvas straight to the updated scene
        let cursor = 0;
        for (const s of shortData.scenes) {
          if (s.sceneNumber === targetScene) break;
          cursor += s.durationSec / narrationSpeed;
        }
        setCurrentTime(cursor + 0.01);
        setImageLoadStatus(`נבחרה תמונה (${resolvedSource}) עבור סצנה ${targetScene}!`);
        setPickerSceneNumber(null);
      } catch {
        setImageLoadStatus('שגיאה בטעינת התמונה שנבחרה.');
      } finally {
        setPickerApplyingId(null);
      }
    },
    [narrationSpeed, pickerSceneNumber, shortData.scenes]
  );

  const fetchTtsBuffer = useCallback(
    async (text: string, voiceId: VoiceId): Promise<ArrayBuffer | null> => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voice: voiceId }),
        });
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    },
    []
  );

  /**
   * Generates TTS per scene in parallel, decodes every AudioBuffer to measure real length,
   * and recalculates each scene's duration to (realAudioDuration + 0.25s breathing room at speed).
   */
  const synthesizeAllScenesTts = useCallback(
    async (
      data: OneClickShortData,
      voiceId: VoiceId,
      speed: NarrationSpeed
    ): Promise<{ syncedData: OneClickShortData; buffers: Array<ArrayBuffer | null> }> => {
      setTtsStatus(`מפיק קריינות מסונכרנת ל-${data.scenes.length} סצנות...`);

      const buffers = await Promise.all(
        data.scenes.map((scene) => fetchTtsBuffer(scene.text, voiceId))
      );

      let decodeCtx: AudioContext | null = null;
      const measuredDurations: number[] = [];

      try {
        decodeCtx = new AudioContext();
        for (let i = 0; i < data.scenes.length; i += 1) {
          const buf = buffers[i];
          if (buf && buf.byteLength > 0) {
            try {
              const decoded = await decodeCtx.decodeAudioData(buf.slice(0));
              // Store base duration so that (base / speed) === (decoded.duration / speed) + 0.25
              measuredDurations.push(
                Number((decoded.duration + 0.25 * speed).toFixed(2))
              );
              continue;
            } catch {
              // Fall back to existing scene duration
            }
          }
          measuredDurations.push(data.scenes[i].durationSec);
        }
      } catch {
        data.scenes.forEach((s) => measuredDurations.push(s.durationSec));
      } finally {
        if (decodeCtx && decodeCtx.state !== 'closed') {
          void decodeCtx.close().catch(() => {});
        }
      }

      sceneTtsBuffersRef.current = buffers;
      const hasAnyAudio = buffers.some((b) => b && b.byteLength > 0);
      ttsArrayBufferRef.current = hasAnyAudio ? (buffers.find(Boolean) ?? null) : null;

      const updatedScenes = data.scenes.map((scene, idx) => ({
        ...scene,
        durationSec: Math.max(1.5, measuredDurations[idx] ?? scene.durationSec),
      }));
      const syncedData = recalculateShortData(data, updatedScenes);

      setTtsStatus(
        hasAnyAudio
          ? `סנכרון הושלם! ${buffers.filter(Boolean).length}/${data.scenes.length} סצנות עם קריינות`
          : 'קריינות שרת לא זמינה — משתמש בתזמון אוטומטי'
      );

      return { syncedData, buffers };
    },
    [fetchTtsBuffer]
  );

  const startMixedAudio = useCallback(
    async (
      _unused: AudioNode | null,
      offsetSec = 0,
      audioBufOverride?: ArrayBuffer | null,
      dataOverride?: OneClickShortData,
      sceneBuffersOverride?: Array<ArrayBuffer | null>
    ) => {
      stopAllAudio();
      if (!soundEnabled) return;

      const activeData = dataOverride ?? shortData;
      const activeEffectiveDur = Number(
        (activeData.totalDurationSec / narrationSpeed).toFixed(2)
      );
      const activeScaledScenes = activeData.scenes.map((s) => ({
        ...s,
        durationSec: s.durationSec / narrationSpeed,
      }));
      const activeSceneBufs = sceneBuffersOverride ?? sceneTtsBuffersRef.current;

      try {
        const externalCtx = new AudioContext();
        if (externalCtx.state === 'suspended') {
          await externalCtx.resume().catch(() => {});
        }

        const hasPerScene = activeSceneBufs.some((b) => b && b.byteLength > 0);
        const rawBuf = audioBufOverride ?? ttsArrayBufferRef.current;

        if (!hasPerScene && !rawBuf && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(activeData.fullScriptEnglish);
          u.lang = 'en-US';
          u.rate = narrationSpeed;
          window.speechSynthesis.speak(u);
        }

        const session = await startStudioAudioMix({
          recordToStream: false,
          externalAudioContext: externalCtx,
          totalDurationSec: activeEffectiveDur,
          scenes: activeScaledScenes,
          voiceArrayBuffer: rawBuf,
          sceneAudioBuffers: hasPerScene ? activeSceneBufs : undefined,
          config: {
            mood: musicMood,
            speed: narrationSpeed,
            musicVolume,
            voiceVolume,
            sfxEnabled,
            sfxVolume,
          },
          offsetSec,
        });
        activeMixRef.current = session;
      } catch {
        // Ignore audio context errors gracefully
      }
    },
    [
      musicMood,
      musicVolume,
      narrationSpeed,
      sfxEnabled,
      sfxVolume,
      shortData,
      soundEnabled,
      stopAllAudio,
      voiceVolume,
    ]
  );

  useEffect(() => {
    if (isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const modelTime = Math.min(shortData.totalDurationSec, currentTime * narrationSpeed);
    let waveformLevels: number[] | null = null;
    if (showWaveform && isPlaying && activeMixRef.current?.analyser) {
      const analyser = activeMixRef.current.analyser;
      if (!freqDataRef.current || freqDataRef.current.length !== analyser.frequencyBinCount) {
        freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }
      analyser.getByteFrequencyData(freqDataRef.current);
      waveformLevels = Array.from(freqDataRef.current, (v) => v / 255);
    }

    drawShortFrame(ctx, shortData, modelTime, visualStateRef.current, captionStyle, {
      ...renderMediaOptions,
      waveformLevels,
    });
  }, [
    shortData,
    currentTime,
    captionStyle,
    narrationSpeed,
    renderMediaOptions,
    showWaveform,
    isPlaying,
    isExporting,
  ]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    playStartRef.current = performance.now() - currentTime * 1000;

    const tick = (now: number) => {
      const elapsed = (now - playStartRef.current) / 1000;
      if (elapsed >= effectiveDurationSec) {
        setCurrentTime(0);
        setIsPlaying(false);
        stopAllAudio();
        return;
      }
      setCurrentTime(elapsed);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, effectiveDurationSec]);

  useEffect(() => {
    return () => {
      stopAllAudio();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [stopAllAudio]);

  const persistShortSnapshot = useCallback(
    (data: OneClickShortData) => {
      const entry: SavedShortEntry = {
        id: data.id,
        savedAt: new Date().toISOString(),
        shortData: data,
        voice,
        captionStyle,
        musicMood,
        narrationSpeed,
        musicVolume,
        voiceVolume,
        sfxEnabled,
      };
      setRecentShorts((prev) => upsertRecentShort(prev, entry));
    },
    [
      captionStyle,
      musicMood,
      musicVolume,
      narrationSpeed,
      sfxEnabled,
      voice,
      voiceVolume,
    ]
  );

  const handleOneClickGenerate = useCallback(
    async (overrideTopic?: string, overrideCategory?: ViralCategory) => {
      const targetTopic =
        (overrideTopic ?? topicInput).trim() || ONE_CLICK_PRESETS[0].topicEnglish;
      const targetCat = overrideCategory ?? selectedCategory;

      setIsGenerating(true);
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      setExportStatus(null);
      setLastExportMeta(null);
      setExportedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setEditingSceneNumber(null);
      ttsArrayBufferRef.current = null;
      sceneTtsBuffersRef.current = [];

      const settings = loadStudioSettings();
      const generated = await generateOneClickShort(
        targetTopic,
        targetCat,
        settings.geminiApiKey
      );
      setShortData(generated);
      setOriginalShortData(generated);

      // Fetch real 9:16 scene images & per-scene TTS in parallel!
      const [, ttsResult] = await Promise.all([
        fetchAllSceneImages(generated),
        synthesizeAllScenesTts(generated, voice, narrationSpeed),
      ]);

      setShortData(ttsResult.syncedData);
      setOriginalShortData(ttsResult.syncedData);
      persistShortSnapshot(ttsResult.syncedData);
      setIsGenerating(false);

      setIsPlaying(true);
      void startMixedAudio(
        null,
        0,
        null,
        ttsResult.syncedData,
        ttsResult.buffers
      );
    },
    [
      fetchAllSceneImages,
      narrationSpeed,
      persistShortSnapshot,
      selectedCategory,
      startMixedAudio,
      stopAllAudio,
      synthesizeAllScenesTts,
      topicInput,
      voice,
    ]
  );

  const handleAutoOptimize = useCallback(() => {
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    ttsArrayBufferRef.current = null;
    sceneTtsBuffersRef.current = [];
    const { short: optimized, recommendedSpeed } = autoOptimizeShort(shortData);
    setShortData(optimized);
    setNarrationSpeed(recommendedSpeed);
    persistShortSnapshot(optimized);
    setTtsStatus('ה-Hook והקצב שודרגו אוטומטית! לחצו "נגן" לסנכרון קריינות מחדש.');
  }, [persistShortSnapshot, shortData, stopAllAudio]);

  const handleSharpenHook = useCallback(() => {
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    ttsArrayBufferRef.current = null;
    sceneTtsBuffersRef.current = [];
    const updated = sharpenShortHook(shortData);
    setShortData(updated);
    persistShortSnapshot(updated);
    setTtsStatus('סצנה 1 חודדה לפתיח עוצר גלילה קצר יותר! לחצו "נגן" להאזנה.');
  }, [persistShortSnapshot, shortData, stopAllAudio]);

  const handleTightenPacing = useCallback(() => {
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    ttsArrayBufferRef.current = null;
    sceneTtsBuffersRef.current = [];
    const { short: tightened, recommendedSpeed } = tightenShortPacing(shortData);
    setShortData(tightened);
    setNarrationSpeed(recommendedSpeed);
    persistShortSnapshot(tightened);
    setTtsStatus('מילים מיותרות קוצצו והקצב הותאם לטווח 2.7–3.2 מילים/שנ׳ (24–32s).');
  }, [persistShortSnapshot, shortData, stopAllAudio]);

  const handleStrengthenLoop = useCallback(() => {
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    ttsArrayBufferRef.current = null;
    sceneTtsBuffersRef.current = [];
    const updated = strengthenShortLoop(shortData);
    setShortData(updated);
    persistShortSnapshot(updated);
    setTtsStatus('סצנה 5 חוזקה בגשר Loop חלק שמחבר חזרה אל סצנה 1!');
  }, [persistShortSnapshot, shortData, stopAllAudio]);

  const handleUpdateScene = useCallback(
    (sceneNumber: number, patch: Partial<ShortScene>) => {
      setShortData((prev) => {
        const nextScenes = prev.scenes.map((s) =>
          s.sceneNumber === sceneNumber ? { ...s, ...patch } : s
        );
        const updated = recalculateShortData(prev, nextScenes);
        if (patch.text !== undefined) {
          ttsArrayBufferRef.current = null;
          sceneTtsBuffersRef.current = [];
        }
        return updated;
      });
    },
    []
  );

  const handleResetScript = useCallback(() => {
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    setEditingSceneNumber(null);
    ttsArrayBufferRef.current = null;
    sceneTtsBuffersRef.current = [];
    setShortData(originalShortData);
    setTtsStatus('התסריט אופס לגרסה המקורית.');
  }, [originalShortData, stopAllAudio]);

  const handleSelectHook = useCallback(
    (hookId: 'A' | 'B' | 'C') => {
      const target = shortData.hooks?.find((h) => h.id === hookId);
      if (!target) return;
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      ttsArrayBufferRef.current = null;
      sceneTtsBuffersRef.current = [];
      setShortData((prev) => {
        const nextScenes = prev.scenes.map((s, idx) =>
          idx === 0 ? { ...s, text: target.text } : s
        );
        return {
          ...recalculateShortData(prev, nextScenes),
          activeHookId: hookId,
          hookEnglish: target.text,
        };
      });
      setTtsStatus(`הוחלף ל-Hook ${hookId} — לחצו "נגן" להאזנה לקריינות החדשה.`);
    },
    [shortData.hooks, stopAllAudio]
  );

  const handleLoadRecent = useCallback(
    (entry: SavedShortEntry) => {
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      setEditingSceneNumber(null);
      setLastExportMeta(null);
      ttsArrayBufferRef.current = null;
      setSelectedCategory(entry.shortData.category);
      setTopicInput(entry.shortData.topic);
      setShortData(entry.shortData);
      setOriginalShortData(entry.shortData);
      setVoice(normalizeVoicePersona(entry.voice));
      setCaptionStyle(entry.captionStyle);
      setMusicMood(entry.musicMood);
      setNarrationSpeed(entry.narrationSpeed);
      setMusicVolume(entry.musicVolume);
      setVoiceVolume(entry.voiceVolume);
      setSfxEnabled(entry.sfxEnabled);
      setTtsStatus(`נטען מהיסטוריה: "${entry.shortData.titleEnglish}"`);
    },
    [stopAllAudio]
  );

  const handleDuplicateRecent = useCallback((entry: SavedShortEntry) => {
    const newId = `short-${Date.now()}`;
    const cloned: SavedShortEntry = {
      ...entry,
      id: newId,
      savedAt: new Date().toISOString(),
      shortData: {
        ...entry.shortData,
        id: newId,
        titleEnglish: `${entry.shortData.titleEnglish} (Copy)`,
      },
    };
    setRecentShorts((prev) => upsertRecentShort(prev, cloned));
  }, []);

  const handleDeleteRecent = useCallback((id: string) => {
    setRecentShorts((prev) => deleteRecentShort(prev, id));
  }, []);

  const handleToggleRecentPlatform = useCallback(
    (id: string, platform: 'youtube' | 'tiktok' | 'reels') => {
      setRecentShorts((prev) => toggleRecentPlatform(prev, id, platform));
    },
    []
  );

  const handleSurpriseMe = useCallback(() => {
    const preset = getRandomPreset(topicInput);
    setSelectedCategory(preset.category);
    setTopicInput(preset.topicEnglish);
    void handleOneClickGenerate(preset.topicEnglish, preset.category);
  }, [handleOneClickGenerate, topicInput]);

  const handleTogglePlay = useCallback(async () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAllAudio();
    } else {
      const startAt = currentTime >= effectiveDurationSec - 0.1 ? 0 : currentTime;
      if (startAt === 0) setCurrentTime(0);
      let activeData = shortData;
      let activeBuffers = sceneTtsBuffersRef.current;
      if (!activeBuffers.some((b) => b && b.byteLength > 0)) {
        const res = await synthesizeAllScenesTts(shortData, voice, narrationSpeed);
        activeData = res.syncedData;
        activeBuffers = res.buffers;
        setShortData(res.syncedData);
      }
      setIsPlaying(true);
      void startMixedAudio(null, startAt, null, activeData, activeBuffers);
    }
  }, [
    currentTime,
    effectiveDurationSec,
    isPlaying,
    narrationSpeed,
    shortData,
    startMixedAudio,
    stopAllAudio,
    synthesizeAllScenesTts,
    voice,
  ]);

  const handleReplay = useCallback(async () => {
    stopAllAudio();
    setCurrentTime(0);
    let activeData = shortData;
    let activeBuffers = sceneTtsBuffersRef.current;
    if (!activeBuffers.some((b) => b && b.byteLength > 0)) {
      const res = await synthesizeAllScenesTts(shortData, voice, narrationSpeed);
      activeData = res.syncedData;
      activeBuffers = res.buffers;
      setShortData(res.syncedData);
    }
    setIsPlaying(true);
    void startMixedAudio(null, 0, null, activeData, activeBuffers);
  }, [narrationSpeed, shortData, startMixedAudio, stopAllAudio, synthesizeAllScenesTts, voice]);

  const sceneOffsets = useMemo(() => {
    const list: Array<{ sceneNumber: number; startSec: number; endSec: number; pct: number }> = [];
    let cursor = 0;
    const total = Math.max(0.1, effectiveDurationSec);
    for (const s of shortData.scenes) {
      const dur = s.durationSec / narrationSpeed;
      list.push({
        sceneNumber: s.sceneNumber,
        startSec: cursor,
        endSec: cursor + dur,
        pct: Math.min(100, (cursor / total) * 100),
      });
      cursor += dur;
    }
    return list;
  }, [effectiveDurationSec, narrationSpeed, shortData.scenes]);

  const handleSeek = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDurationSec, targetSec));
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(clamped);
    },
    [effectiveDurationSec, stopAllAudio]
  );

  const handleJumpToScene = useCallback(
    (direction: 'prev' | 'next' | number) => {
      if (sceneOffsets.length === 0) return;
      if (typeof direction === 'number') {
        const target = sceneOffsets.find((s) => s.sceneNumber === direction);
        if (target) handleSeek(target.startSec + 0.01);
        return;
      }

      // Find current active scene index
      let idx = sceneOffsets.findIndex(
        (s) => currentTime >= s.startSec && currentTime < s.endSec
      );
      if (idx === -1) idx = sceneOffsets.length - 1;
      const nextIdx =
        direction === 'next'
          ? Math.min(sceneOffsets.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      handleSeek(sceneOffsets[nextIdx].startSec + 0.01);
    },
    [currentTime, handleSeek, sceneOffsets]
  );

  const handlePlaySingleScene = useCallback(
    async (scene: ShortScene) => {
      if (isExporting) return;
      stopAllAudio();
      setIsPlaying(false);
      setPreviewingSceneNumber(scene.sceneNumber);

      // Jump preview canvas directly to this scene so user sees + hears it together
      const offset = sceneOffsets.find((o) => o.sceneNumber === scene.sceneNumber);
      if (offset) setCurrentTime(offset.startSec + 0.01);

      try {
        const idx = shortData.scenes.findIndex((s) => s.sceneNumber === scene.sceneNumber);
        let rawBuf = idx >= 0 ? sceneTtsBuffersRef.current[idx] : null;
        if (!rawBuf || rawBuf.byteLength === 0) {
          rawBuf = await fetchTtsBuffer(scene.text, voice);
          if (rawBuf && idx >= 0) {
            sceneTtsBuffersRef.current[idx] = rawBuf;
          }
        }

        if (rawBuf && rawBuf.byteLength > 0) {
          const ctx = new AudioContext();
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const decoded = await ctx.decodeAudioData(rawBuf.slice(0));
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          src.playbackRate.setValueAtTime(narrationSpeed, ctx.currentTime);
          src.connect(ctx.destination);
          src.onended = () => {
            setPreviewingSceneNumber((cur) => (cur === scene.sceneNumber ? null : cur));
            void ctx.close().catch(() => {});
          };
          src.start(0);
          return;
        }
      } catch {
        // Fall back to browser speechSynthesis cleanly
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(scene.text);
        utter.lang = 'en-US';
        utter.rate = Math.min(1.4, Math.max(0.8, narrationSpeed));
        utter.onend = () =>
          setPreviewingSceneNumber((cur) => (cur === scene.sceneNumber ? null : cur));
        utter.onerror = () =>
          setPreviewingSceneNumber((cur) => (cur === scene.sceneNumber ? null : cur));
        window.speechSynthesis.speak(utter);
      } else {
        setPreviewingSceneNumber(null);
      }
    },
    [
      fetchTtsBuffer,
      isExporting,
      narrationSpeed,
      sceneOffsets,
      shortData.scenes,
      stopAllAudio,
      voice,
    ]
  );

  // Convenient keyboard shortcuts: Space (Play/Pause), Left/Right arrows (Jump scenes)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (isExporting) return;

      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleJumpToScene('next');
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleJumpToScene('prev');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleJumpToScene, handleTogglePlay, isExporting]);

  const getSlug = useCallback(() => {
    return (
      shortData.topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'viral-short'
    );
  }, [shortData.topic]);

  const handleDownloadSrt = useCallback(() => {
    const srtContent = buildSrtSubtitles(shortData, narrationSpeed);
    const blob = new Blob([srtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getSlug()}-captions.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportStatus('קובץ כתוביות SRT הורד בהצלחה (מוכן להעלאה ל-YouTube SEO)!');
  }, [getSlug, narrationSpeed, shortData]);

  const handleDownloadThumbnail = useCallback(
    async (variant: ThumbnailVariant = 'A') => {
      await waitForCanvasFonts();
      const offscreen = document.createElement('canvas');
      offscreen.width = CANVAS_W;
      offscreen.height = CANVAS_H;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      drawThumbnailFrame(
        ctx,
        shortData,
        visualStateRef.current,
        captionStyle,
        renderMediaOptions,
        variant
      );

      offscreen.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${getSlug()}-thumbnail-${variant}-1080x1920.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setExportStatus(
          `תמונת ה-Thumbnail Style ${variant} (${
            variant === 'A' ? 'Big Bold Hook' : 'Split Drama'
          } · PNG 1080×1920) הורדה בהצלחה!`
        );
      }, 'image/png');
    },
    [captionStyle, getSlug, renderMediaOptions, shortData]
  );

  const handleTestVoice = useCallback(async () => {
    if (isTestingVoice) return;
    stopAllAudio();
    setIsPlaying(false);
    setIsTestingVoice(true);

    if (testAudioRef.current) {
      testAudioRef.current.pause();
      testAudioRef.current = null;
    }
    if (testAudioUrlRef.current) {
      URL.revokeObjectURL(testAudioUrlRef.current);
      testAudioUrlRef.current = null;
    }

    const persona = VOICES.find((v) => v.id === voice) ?? VOICES[0];
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: persona.sample, voice }),
      });
      if (!res.ok) throw new Error('TTS failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      testAudioUrlRef.current = url;
      const audio = new Audio(url);
      testAudioRef.current = audio;
      audio.onended = () => {
        setIsTestingVoice(false);
        if (testAudioUrlRef.current) {
          URL.revokeObjectURL(testAudioUrlRef.current);
          testAudioUrlRef.current = null;
        }
      };
      audio.onerror = () => {
        setIsTestingVoice(false);
        if (testAudioUrlRef.current) {
          URL.revokeObjectURL(testAudioUrlRef.current);
          testAudioUrlRef.current = null;
        }
      };
      await audio.play();
    } catch {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(persona.sample);
        u.lang = 'en-US';
        u.rate = narrationSpeed;
        u.onend = () => setIsTestingVoice(false);
        u.onerror = () => setIsTestingVoice(false);
        window.speechSynthesis.speak(u);
      } else {
        setIsTestingVoice(false);
      }
    }
  }, [isTestingVoice, narrationSpeed, stopAllAudio, voice]);

  const handleCancelExport = useCallback(() => {
    exportCancelledRef.current = true;
    if (exportRafRef.current) {
      window.clearTimeout(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (exportRecorderRef.current && exportRecorderRef.current.state !== 'inactive') {
      try {
        exportRecorderRef.current.stop();
      } catch {
        // Ignore already-stopped recorder
      }
    }
    if (exportMixRef.current) {
      exportMixRef.current.stop();
      exportMixRef.current = null;
    }
    exportRecorderRef.current = null;
    setIsExporting(false);
    setAutoProduceStep(0);
    setAutoProduceLabel(null);
    setExportProgress(0);
    setExportEtaSec(null);
    setExportStatus('הייצוא בוטל והזיכרון נוקה.');
  }, []);

  const handleExportVideo = useCallback(
    async (overrides?: {
      data?: OneClickShortData;
      buffers?: Array<ArrayBuffer | null>;
      sceneImages?: Record<number, HTMLImageElement | null>;
    }) => {
      if (isExporting) return;
      const canvas = canvasRef.current;
      if (!canvas || typeof MediaRecorder === 'undefined') {
        setExportStatus('הדפדפן אינו תומך בייצוא MediaRecorder. נסו Chrome או Edge.');
        return;
      }

      stopAllAudio();
      exportCancelledRef.current = false;
      setIsPlaying(false);
      setIsExporting(true);
      setExportProgress(0);
      setLastExportMeta(null);
      setExportedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setExportStatus('מכין קריינות מסונכרנת ו-AudioContext...');

      // Wake AudioContext immediately inside user gesture
      let exportAudioCtx: AudioContext | null = null;
      try {
        exportAudioCtx = new AudioContext();
        if (exportAudioCtx.state === 'suspended') {
          await exportAudioCtx.resume().catch(() => {});
        }
      } catch {
        exportAudioCtx = null;
      }

      // Ensure per-scene TTS buffers are ready & durations synced to real audio lengths
      let activeData = overrides?.data ?? shortData;
      let activeBuffers = overrides?.buffers ?? sceneTtsBuffersRef.current;
      if (!activeBuffers.some((b) => b && b.byteLength > 0)) {
        const synced = await synthesizeAllScenesTts(activeData, voice, narrationSpeed);
        activeData = synced.syncedData;
        activeBuffers = synced.buffers;
        setShortData(synced.syncedData);
      }
      const activeSceneBgImages = overrides?.sceneImages ?? sceneBgImages;

    const activeEffectiveDuration = Number(
      (activeData.totalDurationSec / narrationSpeed).toFixed(2)
    );
    const activeScaledScenes = activeData.scenes.map((s) => ({
      ...s,
      durationSec: s.durationSec / narrationSpeed,
    }));
    setExportEtaSec(Math.ceil(activeEffectiveDuration));

    if (exportCancelledRef.current) {
      if (exportAudioCtx && exportAudioCtx.state !== 'closed') {
        void exportAudioCtx.close().catch(() => {});
      }
      setIsExporting(false);
      setExportEtaSec(null);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (exportAudioCtx && exportAudioCtx.state !== 'closed') {
        void exportAudioCtx.close().catch(() => {});
      }
      setIsExporting(false);
      setExportEtaSec(null);
      return;
    }

    // Wait for Montserrat 900 & Anton webfonts before drawing frame 0
    await waitForCanvasFonts();

    // Draw the opening frame BEFORE starting captureStream so frame 0 is never black/blank
    drawShortFrame(ctx, activeData, 0, visualStateRef.current, captionStyle, {
      ...renderMediaOptions,
      sceneBgImages: activeSceneBgImages,
      waveformLevels: null,
    });

    const videoStream = canvas.captureStream(30);
    let combinedStream: MediaStream = videoStream;
    let mixSession: ActiveMixSession | null = null;

    try {
      mixSession = await startStudioAudioMix({
        recordToStream: true,
        externalAudioContext: exportAudioCtx,
        totalDurationSec: activeEffectiveDuration,
        scenes: activeScaledScenes,
        voiceArrayBuffer: ttsArrayBufferRef.current,
        sceneAudioBuffers: activeBuffers.some((b) => b && b.byteLength > 0)
          ? activeBuffers
          : undefined,
        config: {
          mood: musicMood,
          speed: narrationSpeed,
          musicVolume,
          voiceVolume,
          sfxEnabled,
          sfxVolume,
        },
        offsetSec: 0,
      });
      exportMixRef.current = mixSession;

      if (mixSession.mediaStream && mixSession.mediaStream.getAudioTracks().length > 0) {
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...mixSession.mediaStream.getAudioTracks(),
        ]);
      }
    } catch {
      combinedStream = videoStream;
    }

    // Prefer MP4 (avc1 + mp4a) ONLY if genuinely supported, otherwise WebM (VP9/VP8 + Opus)
    const picked =
      MIME_PRIORITIES.find((item) => {
        try {
          return MediaRecorder.isTypeSupported(item.mime);
        } catch {
          return false;
        }
      }) ?? {
        mime: '',
        format: 'WebM' as const,
        label: 'WebM',
      };

    const recorderOptions: MediaRecorderOptions = {
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
      audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      ...(picked.mime ? { mimeType: picked.mime } : {}),
    };

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, recorderOptions);
    } catch {
      recorder = picked.mime
        ? new MediaRecorder(combinedStream, { mimeType: picked.mime })
        : new MediaRecorder(combinedStream);
    }
    exportRecorderRef.current = recorder;

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      if (mixSession) {
        mixSession.stop();
        mixSession = null;
      }
      videoStream.getTracks().forEach((t) => t.stop());
      exportMixRef.current = null;
      exportRecorderRef.current = null;
      if (exportRafRef.current) {
        window.clearTimeout(exportRafRef.current);
        exportRafRef.current = null;
      }

      if (exportCancelledRef.current) {
        chunks.length = 0;
        return;
      }

      const ext = picked.format === 'MP4' ? 'mp4' : 'webm';
      const blob = new Blob(chunks, {
        type: picked.mime || 'video/webm',
      });

      if (blob.size <= 20 * 1024) {
        setExportProgress(0);
        setExportEtaSec(null);
        setExportStatus(
          'שגיאה: הקובץ שיוצא קטן מדי (מתחת ל-20KB). נסו דפדפן Chrome/Edge או בטלו תמונה חיצונית.'
        );
        setIsExporting(false);
        return;
      }

      const filename = `${getSlug()}-1080x1920.${ext}`;
      const previewUrl = URL.createObjectURL(blob);
      setExportedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return previewUrl;
      });

      // Trigger download cleanly using the same Blob URL (revoked on next export / unmount)
      const a = document.createElement('a');
      a.href = previewUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setCurrentTime(activeEffectiveDuration);
      setLastExportMeta({
        format: picked.format,
        codecLabel: picked.label,
        resolution: `${CANVAS_W}×${CANVAS_H}`,
        sizeLabel: formatFileSize(blob.size),
        filename,
      });
      setExportProgress(100);
      setExportEtaSec(0);
      setExportStatus(`הווידאו הורד ואומת (${picked.format} · ${formatFileSize(blob.size)})!`);
      setIsExporting(false);
      setAutoProduceStep(0);
      setAutoProduceLabel(null);
      if (activeQueueId) {
        setDailyQueue((prev) => {
          const next = prev.map((q) =>
            q.id === activeQueueId && q.status === 'draft'
              ? { ...q, status: 'exported' as DailyQueueStatus }
              : q
          );
          try {
            window.localStorage.setItem(DAILY_QUEUE_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore quota issues
          }
          return next;
        });
      }
      setTimeout(() => {
        exportedPreviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    };

    recorder.start(1000);
    const totalMs = activeEffectiveDuration * 1000;
    const startMs = performance.now();
    let lastUiUpdateMs = 0;
    const FRAME_INTERVAL_MS = 1000 / 30;
    const exportFreqBuf = mixSession?.analyser
      ? new Uint8Array(new ArrayBuffer(mixSession.analyser.frequencyBinCount))
      : null;

    const renderExportFrame = () => {
      if (exportCancelledRef.current) return;

      const elapsedMs = performance.now() - startMs;
      const elapsedSec = Math.min(activeEffectiveDuration, elapsedMs / 1000);
      const modelTime = Math.min(activeData.totalDurationSec, elapsedSec * narrationSpeed);

      let waveformLevels: number[] | null = null;
      if (showWaveform && mixSession?.analyser && exportFreqBuf) {
        mixSession.analyser.getByteFrequencyData(exportFreqBuf);
        waveformLevels = Array.from(exportFreqBuf, (v) => v / 255);
      }

      drawShortFrame(ctx, activeData, modelTime, visualStateRef.current, captionStyle, {
        ...renderMediaOptions,
        sceneBgImages: activeSceneBgImages,
        waveformLevels,
      });

      // Throttle React state updates to ~4Hz so the encoder never starves on the main thread
      if (elapsedMs - lastUiUpdateMs >= 250 || elapsedMs >= totalMs) {
        lastUiUpdateMs = elapsedMs;
        const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
        const eta = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
        setExportProgress(pct);
        setExportEtaSec(eta);
        setExportStatus(`מייצא ${picked.format} (${CANVAS_W}×${CANVAS_H})... ${pct}%`);
      }

      if (elapsedMs < totalMs) {
        exportRafRef.current = window.setTimeout(renderExportFrame, FRAME_INTERVAL_MS);
      } else if (recorder.state !== 'inactive') {
        // Flush final encoded chunk cleanly before stopping so the ending is never truncated
        try {
          recorder.requestData();
        } catch {
          // Ignore if unsupported
        }
        exportRafRef.current = window.setTimeout(() => {
          if (recorder.state !== 'inactive' && !exportCancelledRef.current) {
            recorder.stop();
          }
        }, 150);
      }
    };

    renderExportFrame();
  }, [
    activeQueueId,
    captionStyle,
    getSlug,
    isExporting,
    musicMood,
    musicVolume,
    narrationSpeed,
    renderMediaOptions,
    sceneBgImages,
    sfxEnabled,
    sfxVolume,
    shortData,
    showWaveform,
    stopAllAudio,
    synthesizeAllScenesTts,
    voice,
    voiceVolume,
  ]);

  const handleFullAutoProduce = useCallback(
    async (overrideTopic?: string, overrideCategory?: ViralCategory) => {
      if (isGenerating || isExporting || autoProduceStep > 0) return;

      const targetTopic =
        (overrideTopic ?? topicInput).trim() || ONE_CLICK_PRESETS[0].topicEnglish;
      const targetCat = overrideCategory ?? selectedCategory;

      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      setExportStatus(null);
      setLastExportMeta(null);
      setExportedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setEditingSceneNumber(null);
      ttsArrayBufferRef.current = null;
      sceneTtsBuffersRef.current = [];

      try {
        // Step 1 of 4: Write viral English script
        setAutoProduceStep(1);
        setAutoProduceLabel('שלב 1 מתוך 4: כותב תסריט אנגלי ויראלי...');
        setIsGenerating(true);
        const settings = loadStudioSettings();
        const generated = await generateOneClickShort(
          targetTopic,
          targetCat,
          settings.geminiApiKey
        );
        setShortData(generated);
        setOriginalShortData(generated);

        // Step 2 of 4: Generate 5 real 9:16 scene images
        setAutoProduceStep(2);
        setAutoProduceLabel('שלב 2 מתוך 4: יוצר 5 תמונות 9:16 אמיתיות...');
        const loadedImages = await fetchAllSceneImages(generated, visualStyle);

        // Step 3 of 4: Synthesize English narration & sync durations
        setAutoProduceStep(3);
        setAutoProduceLabel('שלב 3 מתוך 4: מקליט קריינות אנגלית ומוזיקה...');
        const ttsResult = await synthesizeAllScenesTts(generated, voice, narrationSpeed);
        setShortData(ttsResult.syncedData);
        setOriginalShortData(ttsResult.syncedData);
        persistShortSnapshot(ttsResult.syncedData);
        setIsGenerating(false);

        // Step 4 of 4: Export 1080x1920 video directly with fresh assets
        setAutoProduceStep(4);
        setAutoProduceLabel('שלב 4 מתוך 4: מייצא וידאו 1080×1920...');
        await handleExportVideo({
          data: ttsResult.syncedData,
          buffers: ttsResult.buffers,
          sceneImages: loadedImages,
        });
      } catch {
        setIsGenerating(false);
        setAutoProduceStep(0);
        setAutoProduceLabel(null);
        setExportStatus('הייצור האוטומטי הופסק עקב שגיאה. נסו שוב.');
      }
    },
    [
      autoProduceStep,
      fetchAllSceneImages,
      handleExportVideo,
      isExporting,
      isGenerating,
      narrationSpeed,
      persistShortSnapshot,
      selectedCategory,
      stopAllAudio,
      synthesizeAllScenesTts,
      topicInput,
      visualStyle,
      voice,
    ]
  );

  const handleNextViralShort = useCallback(() => {
    const nextPreset = getRandomPreset(topicInput);
    setSelectedCategory(nextPreset.category);
    setTopicInput(nextPreset.topicEnglish);
    void handleFullAutoProduce(nextPreset.topicEnglish, nextPreset.category);
  }, [handleFullAutoProduce, topicInput]);

  const handleSystemCheck = useCallback(async () => {
    if (isCheckingSystem) return;
    setIsCheckingSystem(true);

    const results: SystemCheckItem[] = [];

    // 1. Browser MediaRecorder codec detection
    if (typeof MediaRecorder === 'undefined') {
      results.push({
        id: 'codec',
        label: 'MediaRecorder',
        ok: false,
        detail: 'לא נתמך בדפדפן זה',
      });
    } else {
      const supported = MIME_PRIORITIES.find((c) => {
        try {
          return MediaRecorder.isTypeSupported(c.mime);
        } catch {
          return false;
        }
      });
      results.push({
        id: 'codec',
        label: 'ייצוא וידאו',
        ok: Boolean(supported),
        detail: supported ? `${supported.format} (${supported.label})` : 'WebM ברירת מחדל',
      });
    }

    // 2. Parallel live checks on /api/scene-image, /api/tts, /api/short-script
    const [imgRes, ttsRes, scriptRes] = await Promise.all([
      (async (): Promise<SystemCheckItem> => {
        try {
          const r = await fetch(
            `/api/scene-image?prompt=${encodeURIComponent(
              'cinematic glowing cosmos night sky'
            )}&category=${encodeURIComponent('Space Mysteries')}&style=${encodeURIComponent(
              visualStyle
            )}&seed=syscheck-${Date.now()}`
          );
          if (!r.ok) {
            return { id: 'image', label: 'תמונות 9:16', ok: false, detail: `HTTP ${r.status}` };
          }
          const src = r.headers.get('X-Image-Source') || 'Photo';
          const blob = await r.blob();
          const kb = Math.round(blob.size / 1024);
          return {
            id: 'image',
            label: 'תמונות 9:16',
            ok: blob.type.startsWith('image/') && blob.size > 8192,
            detail: `${src} · ${kb} KB`,
          };
        } catch {
          return { id: 'image', label: 'תמונות 9:16', ok: false, detail: 'שגיאת חיבור' };
        }
      })(),
      (async (): Promise<SystemCheckItem> => {
        try {
          const r = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: 'System check complete. Ready to create viral shorts.',
              voice,
            }),
          });
          if (!r.ok) {
            return { id: 'tts', label: 'קריינות MP3', ok: false, detail: `HTTP ${r.status}` };
          }
          const blob = await r.blob();
          const kb = Math.round(blob.size / 1024);
          return {
            id: 'tts',
            label: 'קריינות MP3',
            ok: blob.size > 5120,
            detail: `MP3 · ${kb} KB`,
          };
        } catch {
          return { id: 'tts', label: 'קריינות MP3', ok: false, detail: 'שגיאת חיבור' };
        }
      })(),
      (async (): Promise<SystemCheckItem> => {
        try {
          const settings = loadStudioSettings();
          const r = await fetch('/api/short-script', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(settings.geminiApiKey ? { 'x-gemini-api-key': settings.geminiApiKey } : {}),
            },
            body: JSON.stringify({
              topic: topicInput.trim() || ONE_CLICK_PRESETS[0].topicEnglish,
              category: selectedCategory,
            }),
          });
          if (!r.ok) {
            return { id: 'script', label: 'מנוע תסריט', ok: false, detail: `HTTP ${r.status}` };
          }
          const data = (await r.json()) as { mode?: 'ai' | 'local'; scenes?: unknown[] };
          const modeLabel = data.mode === 'ai' ? 'AI Mode (Gemini)' : 'Fast Local';
          const has5 = Array.isArray(data.scenes) && data.scenes.length === 5;
          return {
            id: 'script',
            label: 'מנוע תסריט',
            ok: has5,
            detail: `${modeLabel} · ${data.scenes?.length ?? 0} סצנות`,
          };
        } catch {
          return { id: 'script', label: 'מנוע תסריט', ok: false, detail: 'שגיאת חיבור' };
        }
      })(),
    ]);

    setSystemChecks([imgRes, ttsRes, scriptRes, ...results]);
    setIsCheckingSystem(false);
  }, [isCheckingSystem, selectedCategory, topicInput, visualStyle, voice]);

  const handleDownloadFullBundle = useCallback(() => {
    if (!exportedVideoUrl) return;
    const filename = lastExportMeta?.filename || `${getSlug()}-1080x1920.webm`;
    const a = document.createElement('a');
    a.href = exportedVideoUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => handleDownloadThumbnail(), 280);
    setTimeout(() => handleDownloadSrt(), 560);
    setExportStatus('חבילת העלאה מלאה הורדה: וידאו + Thumbnail PNG + כתוביות SRT!');
  }, [exportedVideoUrl, getSlug, handleDownloadSrt, handleDownloadThumbnail, lastExportMeta]);

  const effectiveYoutubeTitle = useMemo(() => {
    const base = shortData.youtubeTitle.trim();
    if (!seriesPart) return base;
    if (base.toLowerCase().includes(seriesPart.toLowerCase())) return base;
    return `${base} (${seriesPart})`;
  }, [seriesPart, shortData.youtubeTitle]);

  const ctrTitles = useMemo(() => {
    const cleanTopic = shortData.topic.trim().replace(/[?.!]+$/, '');
    const shortTopic = cleanTopic.length > 52 ? `${cleanTopic.slice(0, 49)}...` : cleanTopic;
    const partSuffix = seriesPart ? ` (${seriesPart})` : '';
    return [
      effectiveYoutubeTitle,
      `Nobody Tells You This About ${shortTopic}${partSuffix} 😱`,
      `I Tested ${shortTopic}${partSuffix} — Here's The Truth`,
    ];
  }, [effectiveYoutubeTitle, seriesPart, shortData.topic]);

  const effectiveYoutubeDescription = useMemo(() => {
    const cleanLink = affiliateLink.trim();
    if (!cleanLink) return shortData.youtubeDescription;
    return `${shortData.youtubeDescription}\n\n🔗 Check out our top pick here: ${cleanLink}`;
  }, [affiliateLink, shortData.youtubeDescription]);

  const pinnedCommentCta = useMemo(() => {
    const cleanTopic = shortData.topic.trim().replace(/[?.!]+$/, '');
    const base = `Did you already know this about "${cleanTopic}"? 👇 Comment YES or NO — and tag a friend who needs to see this!`;
    const cleanLink = affiliateLink.trim();
    if (!cleanLink) return base;
    return `${base}\n🔗 Grab the link here: ${cleanLink}`;
  }, [affiliateLink, shortData.topic]);

  const fullYoutubePackText = useMemo(() => {
    const titleBlock = ctrTitles.map((t, i) => `Option ${i + 1}: ${t}`).join('\n');
    return [
      `TITLE:\n${effectiveYoutubeTitle}`,
      `CTR ALTERNATIVES:\n${titleBlock}`,
      `DESCRIPTION:\n${effectiveYoutubeDescription}`,
      `HASHTAGS:\n${shortData.youtubeHashtags.join(' ')}`,
      `PINNED COMMENT:\n${pinnedCommentCta}`,
    ].join('\n\n');
  }, [
    ctrTitles,
    effectiveYoutubeDescription,
    effectiveYoutubeTitle,
    pinnedCommentCta,
    shortData.youtubeHashtags,
  ]);

  const tiktokPack = useMemo(() => {
    const cleanBase = effectiveYoutubeTitle.replace(/#shorts/gi, '').trim();
    const shortCaption =
      cleanBase.length > 110 ? `${cleanBase.slice(0, 107).trim()}...` : cleanBase;
    const catTag = `#${shortData.category.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'facts'}`;
    const baseTags = shortData.youtubeHashtags
      .map((h) => h.trim())
      .filter((h) => h && h.toLowerCase() !== '#shorts');
    const hashtags = Array.from(
      new Set(['#fyp', '#foryou', '#learnontiktok', '#viral', catTag, ...baseTags])
    ).slice(0, 6);
    const cleanLink = affiliateLink.trim();
    const affLine = cleanLink ? `\n🔗 Check link in bio: ${cleanLink}` : '';
    const copyText = `${shortCaption}${affLine}\n\n${hashtags.join(' ')}`;
    return { title: shortCaption, hashtags, copyText };
  }, [affiliateLink, effectiveYoutubeTitle, shortData.category, shortData.youtubeHashtags]);

  const reelsPack = useMemo(() => {
    const cleanBase = effectiveYoutubeTitle.replace(/#shorts/gi, '').trim();
    const hook = (shortData.hookEnglish || shortData.scenes[0]?.text || '').trim();
    const catTag = `#${shortData.category.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'facts'}`;
    const baseTags = shortData.youtubeHashtags
      .map((h) => h.trim())
      .filter((h) => h && h.toLowerCase() !== '#shorts');
    const hashtags = Array.from(
      new Set(['#reels', '#reelsinstagram', '#explorepage', '#didyouknow', '#viral', catTag, ...baseTags])
    ).slice(0, 8);
    const cleanLink = affiliateLink.trim();
    const affLine = cleanLink ? `\n🔗 Grab the link in bio: ${cleanLink}` : '';
    const caption = `${cleanBase}\n\n${hook}\nSave this for later & send to a friend!${affLine}`;
    const copyText = `${caption}\n\n${hashtags.join(' ')}`;
    return { title: cleanBase, caption, hashtags, copyText };
  }, [
    affiliateLink,
    effectiveYoutubeTitle,
    shortData.category,
    shortData.hookEnglish,
    shortData.scenes,
    shortData.youtubeHashtags,
  ]);

  const handleDownloadDeliveryBrief = useCallback(() => {
    const safeSpeed = Math.max(0.5, narrationSpeed || 1.0);
    let cursor = 0;
    const scriptLines = shortData.scenes.map((scene) => {
      const scaledDur = scene.durationSec / safeSpeed;
      const start = cursor.toFixed(1);
      cursor += scaledDur;
      const end = cursor.toFixed(1);
      return `Scene ${scene.sceneNumber} (${start}s - ${end}s) [${scene.label}]\n${scene.text.trim()}`;
    });

    const divider = '============================================================';
    const brief = [
      divider,
      'SHORT VIDEO DELIVERY BRIEF',
      divider,
      `Title: ${effectiveYoutubeTitle}`,
      `Topic: ${shortData.topic}`,
      `Category: ${shortData.category}`,
      `Estimated Duration: ${Math.round(effectiveDurationSec)}s (${narrationSpeed}x speed)`,
      seriesPart ? `Series Tag: ${seriesPart}` : null,
      showWatermark && channelWatermark.trim()
        ? `Brand / Client: ${channelWatermark.trim()}`
        : !showWatermark
          ? 'Branding: Clean White-Label (Watermark Hidden)'
          : null,
      affiliateLink.trim() ? `Affiliate / Product Link: ${affiliateLink.trim()}` : null,
      '',
      '------------------------------------------------------------',
      '1. YOUTUBE SHORTS PACK',
      '------------------------------------------------------------',
      `Main Title:\n${effectiveYoutubeTitle}`,
      '',
      'CTR Alternative Titles:',
      ...ctrTitles.map((t, idx) => `  Option ${idx + 1}: ${t}`),
      '',
      `Description:\n${effectiveYoutubeDescription}`,
      '',
      `Hashtags:\n${shortData.youtubeHashtags.join(' ')}`,
      '',
      `Pinned Comment:\n${pinnedCommentCta}`,
      '',
      '------------------------------------------------------------',
      '2. TIKTOK PACK',
      '------------------------------------------------------------',
      tiktokPack.copyText,
      '',
      '------------------------------------------------------------',
      '3. INSTAGRAM REELS PACK',
      '------------------------------------------------------------',
      reelsPack.copyText,
      '',
      '------------------------------------------------------------',
      '4. FULL SCRIPT (5 SCENES)',
      '------------------------------------------------------------',
      scriptLines.join('\n\n'),
      '',
      divider,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const blob = new Blob([brief], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getSlug()}-delivery-brief.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportStatus('חבילת מסירה מלאה (Delivery Brief TXT) הורדה בהצלחה!');
  }, [
    affiliateLink,
    channelWatermark,
    ctrTitles,
    effectiveDurationSec,
    effectiveYoutubeDescription,
    effectiveYoutubeTitle,
    getSlug,
    narrationSpeed,
    pinnedCommentCta,
    reelsPack.copyText,
    seriesPart,
    shortData.category,
    shortData.scenes,
    shortData.topic,
    shortData.youtubeHashtags,
    showWatermark,
    tiktokPack.copyText,
  ]);

  const channelStats = useMemo(() => {
    const exportedCount = dailyQueue.filter(
      (q) => q.status === 'exported' || q.status === 'uploaded'
    ).length;
    const uploadedCount = dailyQueue.filter((q) => q.status === 'uploaded').length;
    const avgRetention =
      recentShorts.length > 0
        ? Math.round(
            recentShorts.reduce(
              (sum, entry) =>
                sum +
                analyzeRetentionScore(entry.shortData, entry.narrationSpeed || 1.1)
                  .totalScore,
              0
            ) / recentShorts.length
          )
        : 0;
    return {
      exportedCount,
      uploadedCount,
      avgRetention,
      recentCount: recentShorts.length,
    };
  }, [dailyQueue, recentShorts]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return dailyQueue.filter((item) => {
      const catOk =
        queueCategoryFilter === 'ALL' || item.shortData.category === queueCategoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.shortData.topic.toLowerCase().includes(q) ||
        item.shortData.category.toLowerCase().includes(q) ||
        item.shortData.youtubeTitle.toLowerCase().includes(q)
      );
    });
  }, [dailyQueue, queueCategoryFilter, queueSearch]);

  const queuePlanText = useMemo(() => {
    if (dailyQueue.length === 0) return '';
    return dailyQueue
      .map(
        (item, idx) =>
          `${idx + 1}. [${item.shortData.category}] (${item.status}) ${item.shortData.topic}\n   Title: ${item.shortData.youtubeTitle}`
      )
      .join('\n\n');
  }, [dailyQueue]);

  const handleExportQueueJson = useCallback(() => {
    if (dailyQueue.length === 0) return;
    const payload = dailyQueue.map((item, idx) => ({
      order: idx + 1,
      status: item.status,
      category: item.shortData.category,
      topic: item.shortData.topic,
      youtubeTitle: item.shortData.youtubeTitle,
      youtubeDescription: item.shortData.youtubeDescription,
      youtubeHashtags: item.shortData.youtubeHashtags,
      totalDurationSec: item.shortData.totalDurationSec,
      createdAt: item.createdAt,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shorts-queue-plan-${dailyQueue.length}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [dailyQueue]);

  const persistDailyQueue = useCallback((next: DailyQueueItem[]) => {
    setDailyQueue(next);
    try {
      window.localStorage.setItem(DAILY_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handlePrepareDailyQueue = useCallback(
    async (targetSize: 3 | 5 = 3) => {
      if (isPreparingQueue || isGenerating || isExporting) return;
      setIsPreparingQueue(true);

      try {
        const recentTopics = new Set(
          recentShorts.map((entry) => entry.shortData.topic.trim().toLowerCase())
        );

        // Shuffle categories so we get distinct viral categories first
        const shuffledCats = [...VIRAL_CATEGORIES].sort(() => Math.random() - 0.5);
        const pickedPresets: Array<(typeof ONE_CLICK_PRESETS)[number]> = [];
        const pickedIds = new Set<string>();

        for (const cat of shuffledCats) {
          if (pickedPresets.length >= targetSize) break;
          const inCat = ONE_CLICK_PRESETS.filter(
            (p) => p.category === cat && !pickedIds.has(p.id)
          );
          const freshInCat = inCat.filter(
            (p) => !recentTopics.has(p.topicEnglish.trim().toLowerCase())
          );
          const pool = freshInCat.length > 0 ? freshInCat : inCat;
          if (pool.length > 0) {
            const choice = pool[Math.floor(Math.random() * pool.length)];
            pickedPresets.push(choice);
            pickedIds.add(choice.id);
          }
        }

        // Fill any remaining slots if needed without duplicates
        if (pickedPresets.length < targetSize) {
          const remaining = ONE_CLICK_PRESETS.filter(
            (p) =>
              !pickedIds.has(p.id) &&
              !recentTopics.has(p.topicEnglish.trim().toLowerCase())
          );
          const fallbackPool =
            remaining.length > 0
              ? remaining
              : ONE_CLICK_PRESETS.filter((p) => !pickedIds.has(p.id));
          for (const preset of fallbackPool.sort(() => Math.random() - 0.5)) {
            if (pickedPresets.length >= targetSize) break;
            pickedPresets.push(preset);
            pickedIds.add(preset.id);
          }
        }

        const settings = loadStudioSettings();
        const generatedList = await Promise.all(
          pickedPresets.map((preset) =>
            generateOneClickShort(preset.topicEnglish, preset.category, settings.geminiApiKey)
          )
        );

        const nowIso = new Date().toISOString();
        const queueItems: DailyQueueItem[] = generatedList.map((data, idx) => ({
          id: `q-${Date.now()}-${idx}`,
          createdAt: nowIso,
          status: 'draft',
          shortData: data,
        }));

        persistDailyQueue(queueItems);
        setQueueSearch('');
        setQueueCategoryFilter('ALL');

        if (queueItems.length > 0) {
          const first = queueItems[0];
          setActiveQueueId(first.id);
          setSelectedCategory(first.shortData.category);
          setTopicInput(first.shortData.topic);
          setShortData(first.shortData);
          setOriginalShortData(first.shortData);
          setEditingSceneNumber(null);
          ttsArrayBufferRef.current = null;
          sceneTtsBuffersRef.current = [];
          setExportStatus(
            targetSize === 5
              ? 'הוכן תור שבועי של 5 סרטונים חדשים מקטגוריות שונות!'
              : 'הוכן תור יומי של 3 סרטונים חדשים מקטגוריות שונות!'
          );
        }
      } finally {
        setIsPreparingQueue(false);
      }
    },
    [isExporting, isGenerating, isPreparingQueue, persistDailyQueue, recentShorts]
  );

  const handleLoadQueueItem = useCallback(
    (item: DailyQueueItem) => {
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveQueueId(item.id);
      setSelectedCategory(item.shortData.category);
      setTopicInput(item.shortData.topic);
      setShortData(item.shortData);
      setOriginalShortData(item.shortData);
      setEditingSceneNumber(null);
      ttsArrayBufferRef.current = null;
      sceneTtsBuffersRef.current = [];
      setExportStatus(`נטען מהתור היומי: ${item.shortData.topic}`);
    },
    [stopAllAudio]
  );

  const handleUpdateQueueStatus = useCallback(
    (id: string, status: DailyQueueStatus) => {
      const next = dailyQueue.map((q) => (q.id === id ? { ...q, status } : q));
      persistDailyQueue(next);
      if (status === 'uploaded') {
        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        const yest = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
        setUploadStreak((prev) => {
          const nextStreak =
            prev.lastDate === today
              ? prev
              : prev.lastDate === yest
                ? { count: prev.count + 1, lastDate: today }
                : { count: 1, lastDate: today };
          try {
            window.localStorage.setItem(
              UPLOAD_STREAK_STORAGE_KEY,
              JSON.stringify(nextStreak)
            );
          } catch {
            // Ignore storage quota errors
          }
          return nextStreak;
        });
      }
    },
    [dailyQueue, persistDailyQueue]
  );

  const handleExportFullBackupJson = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      exportedAt: new Date().toISOString(),
      weeklyUploadGoal: WEEKLY_UPLOAD_GOAL,
      uploadStreak,
      recentShorts,
      dailyQueue,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-city-backup-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportStatus('גיבוי מלא של היסטוריית הסרטונים והתור הורד כקובץ JSON!');
  }, [dailyQueue, recentShorts, uploadStreak]);

  const handleApplyChannelPreset = useCallback(
    (preset: ChannelPreset) => {
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveChannelPresetId(preset.id);
      setSelectedCategory(preset.category);
      setVisualStyle(preset.visualStyle);
      setCaptionStyle(preset.captionStyle);
      setVoice(preset.voice);
      setMusicMood(preset.musicMood);
      setNarrationSpeed(preset.narrationSpeed);
      setChannelWatermark(preset.watermark);
      try {
        window.localStorage.setItem('agent_city_channel_watermark_v1', preset.watermark);
      } catch {
        // Ignore storage quota errors
      }
      ttsArrayBufferRef.current = null;
      sceneTtsBuffersRef.current = [];
      const firstTopic = ONE_CLICK_PRESETS.find((p) => p.category === preset.category);
      if (firstTopic) {
        const next = buildSmartFallbackShort(firstTopic.topicEnglish, preset.category);
        setTopicInput(firstTopic.topicEnglish);
        setShortData(next);
        setOriginalShortData(next);
        setEditingSceneNumber(null);
      }
      setExportStatus(`הוחל פרופיל ערוץ: ${preset.name} (${preset.narrationSpeed}x)`);
    },
    [stopAllAudio]
  );

  const tabs: Array<{ id: StudioTabId; label: string; icon: React.ReactNode }> = [
    { id: 'scenes', label: 'סצנות וציון', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'audio', label: 'קול ומוזיקה', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
    { id: 'style', label: 'עיצוב וכתוביות', icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'export', label: 'הפצה ו-SEO', icon: <Video className="h-3.5 w-3.5" /> },
  ];

  return (
    <section
      aria-label="סטודיו יצירת סרטון בלחיצה אחת"
      className="studio-surface overflow-x-hidden rounded-2xl border border-cyan-400/25 p-4 shadow-2xl shadow-black/40 sm:p-6"
    >
      {/* CLEAN TOP HERO: Topic Input + Primary One-Click Button + Viral Idea Chips */}
      <div className="space-y-4 border-b border-white/10 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2 text-[11px] font-semibold text-cyan-200">
              1080×1920 · 8Mbps HD
            </span>
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/12 px-2 font-mono text-[11px] font-bold text-amber-200">
              Retention: {retention.totalScore}/100
            </span>
            <span
              dir="ltr"
              className={`inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-[11px] font-bold ${
                shortData.source === 'gemini'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-purple-400/35 bg-purple-500/15 text-purple-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  shortData.source === 'gemini' ? 'bg-emerald-300' : 'bg-purple-300'
                }`}
              />
              {shortData.source === 'gemini' ? 'AI Mode' : 'Fast Local Mode'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="system-check-btn"
              disabled={isCheckingSystem || isExporting}
              onClick={() => void handleSystemCheck()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/22 disabled:opacity-50 cursor-pointer"
            >
              {isCheckingSystem ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Activity className="h-3.5 w-3.5" />
              )}
              <span>{isCheckingSystem ? 'בודק מערכת...' : 'בדוק מוכנות מערכת'}</span>
            </button>

            <button
              type="button"
              id="surprise-me-btn"
              disabled={isGenerating || isExporting}
              onClick={handleSurpriseMe}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>הפתע אותי</span>
            </button>
          </div>
        </div>

        {systemChecks && (
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-slate-950/85 p-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {systemChecks.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] ${
                  item.ok
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                    : 'border-amber-400/40 bg-amber-500/12 text-amber-100'
                }`}
              >
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                )}
                <div className="min-w-0 flex-1">
                  <span className="block font-bold">{item.label}</span>
                  <span dir="ltr" className="block truncate font-mono text-[10px] opacity-85">
                    {item.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4 Monetization Channel Presets (1-click full studio profile) */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold text-zinc-400">
            פרופילי ערוץ מוכנים לרווחים (Monetization Presets — לחיצה אחת מגדירה קול, מוזיקה, סגנון וכתוביות):
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {CHANNEL_PRESETS.map((preset) => {
              const active = activeChannelPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  id={`channel-preset-${preset.id}`}
                  disabled={isGenerating || isExporting || autoProduceStep > 0}
                  onClick={() => handleApplyChannelPreset(preset)}
                  className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-emerald-400/60 bg-emerald-500/18 text-white shadow-md shadow-emerald-500/10'
                      : 'border-white/10 bg-slate-950/75 text-zinc-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <span dir="ltr" className="text-xs font-extrabold">
                    {preset.name}
                  </span>
                  <span dir="ltr" className="font-mono text-[10px] text-cyan-200/85">
                    {preset.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Single prominent input + CTA row */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            id="one-click-topic"
            type="text"
            dir="ltr"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            disabled={isGenerating || isExporting}
            placeholder="Enter a viral English Short topic (e.g. Why water freezes in mid-air)"
            className="flex-1 rounded-xl border border-white/15 bg-slate-950/90 px-4 py-3.5 text-left text-sm text-white placeholder:text-zinc-500 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
          />
          <button
            type="button"
            id="one-click-generate-btn"
            dir="ltr"
            disabled={isGenerating || isExporting || autoProduceStep > 0}
            onClick={() => void handleOneClickGenerate()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/25 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isGenerating && autoProduceStep === 0 ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            <span>{isGenerating && autoProduceStep === 0 ? 'Generating...' : 'Generate Full English Short'}</span>
          </button>
        </div>

        {/* 1-Click Full Auto Produce Primary Action + 4-Step Progress Bar */}
        <div className="space-y-2.5">
          <button
            type="button"
            id="full-auto-produce-btn"
            disabled={isGenerating || isExporting || autoProduceStep > 0}
            onClick={() => void handleFullAutoProduce()}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-amber-300/40 bg-gradient-to-l from-amber-400 via-orange-400 to-rose-400 px-6 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-amber-500/20 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            {autoProduceStep > 0 ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4 fill-slate-950" />
            )}
            <span>
              {autoProduceStep > 0 && autoProduceLabel
                ? autoProduceLabel
                : 'צור וייצא סרטון מוכן בקליק אחד (תסריט → 5 תמונות → קריינות → וידאו 1080×1920)'}
            </span>
          </button>

          {autoProduceStep > 0 && (
            <div className="rounded-xl border border-amber-400/30 bg-slate-950/90 p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { step: 1, title: '1/4 תסריט אנגלי' },
                  { step: 2, title: '2/4 5 תמונות 9:16' },
                  { step: 3, title: '3/4 קריינות ומוזיקה' },
                  { step: 4, title: '4/4 ייצוא 1080×1920' },
                ].map((item) => {
                  const done = autoProduceStep > item.step;
                  const active = autoProduceStep === item.step;
                  return (
                    <div
                      key={item.step}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                        done
                          ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                          : active
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                            : 'border-white/10 bg-white/5 text-zinc-500'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      ) : active ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                      ) : null}
                      <span>{item.title}</span>
                    </div>
                  );
                })}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-400 via-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{
                    width: `${
                      autoProduceStep === 4
                        ? 75 + Math.round(exportProgress * 0.25)
                        : (autoProduceStep - 0.5) * 25
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Compact Category + Viral Idea Chips */}
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {VIRAL_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  dir="ltr"
                  disabled={isGenerating || isExporting}
                  onClick={() => {
                    setSelectedCategory(cat);
                    const firstInCat = ONE_CLICK_PRESETS.find((p) => p.category === cat);
                    if (firstInCat) {
                      const next = buildSmartFallbackShort(firstInCat.topicEnglish, cat);
                      setTopicInput(firstInCat.topicEnglish);
                      setShortData(next);
                      setOriginalShortData(next);
                      setEditingSceneNumber(null);
                      ttsArrayBufferRef.current = null;
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/10 bg-slate-950/60 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`rounded px-1 py-0.5 text-[8px] font-bold ${
                      getCategoryRpmTier(cat).tier === 'high-rpm'
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'bg-purple-500/20 text-purple-200'
                    }`}
                  >
                    {getCategoryRpmTier(cat).label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categoryPresets.map((preset) => {
              const active =
                topicInput.trim().toLowerCase() === preset.topicEnglish.toLowerCase();
              const rpm = getCategoryRpmTier(preset.category, preset);
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isGenerating || isExporting}
                  onClick={() => {
                    const next = buildSmartFallbackShort(
                      preset.topicEnglish,
                      preset.category
                    );
                    setTopicInput(preset.topicEnglish);
                    setShortData(next);
                    setOriginalShortData(next);
                    setEditingSceneNumber(null);
                    ttsArrayBufferRef.current = null;
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/18 text-cyan-100'
                      : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span>{preset.labelHebrew}</span>
                  <span
                    dir="ltr"
                    className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${
                      rpm.tier === 'high-rpm'
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'bg-purple-500/20 text-purple-200'
                    }`}
                  >
                    {rpm.label}
                  </span>
                </button>
              );
            })}
            {(ttsStatus || imageLoadStatus) && (
              <div className="mr-auto flex flex-wrap items-center gap-2 text-[11px]">
                {imageLoadStatus && (
                  <span className="text-amber-300">{imageLoadStatus}</span>
                )}
                {ttsStatus && (
                  <span className="text-cyan-300">{ttsStatus}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* VISUAL STYLE SELECTOR & 5-SCENE STORYBOARD STRIP */}
      <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/75 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>סגנון ויזואלי וסטוריבורד (5 סצנות)</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_STYLES.map((st) => {
                const active = visualStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={isGenerating || isExporting || isRegeneratingAll}
                    onClick={() => setVisualStyle(st.id)}
                    title={st.label}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-100 shadow-sm shadow-amber-500/10'
                        : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {st.labelHe}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="refresh-weak-images-btn"
              disabled={isGenerating || isExporting || isRegeneratingAll}
              onClick={() => void handleRefreshWeakImages()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>רענן רק תמונות חלשות</span>
            </button>

            <button
              type="button"
              disabled={isGenerating || isExporting || isRegeneratingAll}
              onClick={() => void handleRegenerateAllImages()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isRegeneratingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isRegeneratingAll ? 'מחליף תמונות...' : 'החלף את כל התמונות'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {shortData.scenes.map((scene) => {
            const imgUrl = sceneBgUrls[scene.sceneNumber] || globalBgUrl;
            const sourceTag = sceneImageSources[scene.sceneNumber];
            const quality = classifyImageQuality(sourceTag);
            const isFallback = Boolean(imgUrl && quality.tier === 'fallback');
            const isBusy = Boolean(regeneratingScenes[scene.sceneNumber]) || isRegeneratingAll;
            const scaledDur = (scene.durationSec / narrationSpeed).toFixed(1);
            const isEditingThisPrompt = editingPromptScene === scene.sceneNumber;
            const qualityBadgeCls =
              quality.tier === 'ai-hd'
                ? 'border-cyan-400/45 bg-cyan-500/25 text-cyan-100'
                : quality.tier === 'verified-photo'
                  ? 'border-emerald-400/40 bg-emerald-500/25 text-emerald-100'
                  : 'border-amber-400/60 bg-amber-500/30 text-amber-100';

            return (
              <div
                key={scene.sceneNumber}
                className={`group relative flex flex-col overflow-hidden rounded-xl border bg-zinc-900/70 transition-colors ${
                  isFallback
                    ? 'border-amber-400/70 ring-1 ring-amber-400/45 shadow-md shadow-amber-500/15'
                    : 'border-white/10'
                }`}
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden bg-slate-900">
                  {imgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={`Scene ${scene.sceneNumber}`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-b from-slate-900 to-slate-950 p-2 text-center">
                      <ImagePlus className="h-5 w-5 text-zinc-600" />
                      <span className="text-[10px] text-zinc-500">ממתין לתמונה</span>
                    </div>
                  )}

                  {isBusy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px]">
                      <Loader2 className="h-5 w-5 animate-spin text-amber-300" />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-1 bg-gradient-to-b from-black/75 to-transparent p-1.5">
                    <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      #{scene.sceneNumber}
                    </span>
                    <span className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
                      {scaledDur}s
                    </span>
                  </div>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-1 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-1.5 pt-6">
                    {imgUrl && (
                      <span
                        dir="ltr"
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${qualityBadgeCls}`}
                      >
                        {quality.label}
                      </span>
                    )}
                    {sourceTag ? (
                      <span
                        dir="ltr"
                        className="inline-block max-w-full truncate rounded border border-white/15 bg-black/55 px-1.5 py-0.5 font-mono text-[8px] font-medium text-zinc-200"
                      >
                        {sourceTag}
                      </span>
                    ) : (
                      <span className="inline-block rounded border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9px] text-zinc-300">
                        {scene.label}
                      </span>
                    )}
                  </div>
                </div>

                {isEditingThisPrompt ? (
                  <div className="space-y-1.5 border-t border-white/10 bg-slate-950/90 p-2">
                    <textarea
                      dir="ltr"
                      rows={3}
                      value={promptDraft}
                      onChange={(e) => setPromptDraft(e.target.value)}
                      placeholder="Describe scene visuals in English (no text)"
                      className="w-full resize-none rounded-md border border-amber-400/40 bg-slate-900 p-1.5 text-left text-[10px] text-white placeholder:text-zinc-500 focus:outline-none"
                    />
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleSaveScenePrompt(scene.sceneNumber, true)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded bg-amber-400 px-1.5 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        <span>שמור וטען</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPromptScene(null)}
                        className="rounded border border-white/15 px-1.5 py-1 text-[10px] text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 border-t border-white/10 bg-slate-950/70 p-1.5">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => void handlePlaySingleScene(scene)}
                      title="השמע סצנה זו"
                      aria-label={`השמע סצנה ${scene.sceneNumber}`}
                      className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-[10px] transition-colors cursor-pointer disabled:opacity-50 ${
                        previewingSceneNumber === scene.sceneNumber
                          ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                          : 'border-white/15 bg-white/5 text-cyan-200 hover:border-cyan-400/40 hover:bg-cyan-500/15'
                      }`}
                    >
                      {previewingSceneNumber === scene.sceneNumber ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || isExporting}
                      onClick={() => void handleRegenerateSceneImage(scene.sceneNumber)}
                      title="החלף תמונה"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/12 px-1.5 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/22 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>החלף</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || isExporting}
                      onClick={() => {
                        setEditingPromptScene(scene.sceneNumber);
                        setPromptDraft(
                          scene.visualPrompt || `${scene.text}, cinematic photo, no text`
                        );
                      }}
                      title="ערוך תיאור תמונה (visualPrompt)"
                      className="inline-flex items-center justify-center rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-zinc-300 hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {!isEditingThisPrompt && (
                  <div className="space-y-1.5 border-t border-white/5 bg-slate-950/80 px-1.5 pb-1.5 pt-1">
                    <button
                      type="button"
                      disabled={isBusy || isExporting}
                      onClick={() => void handleOpenImagePicker(scene)}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/12 px-1.5 py-1 text-[10px] font-bold text-cyan-100 hover:bg-cyan-500/22 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <Images className="h-3 w-3" />
                      <span>בחר מ-4 תמונות</span>
                    </button>
                    <label
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-1 text-[10px] font-semibold text-emerald-100 transition-colors ${
                        isBusy || isExporting
                          ? 'pointer-events-none opacity-50'
                          : 'cursor-pointer hover:bg-emerald-500/20'
                      }`}
                    >
                      <Upload className="h-3 w-3" />
                      <span>העלה תמונה</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={isBusy || isExporting}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleSceneImageUpload(scene.sceneNumber, file);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <div
                      className="grid grid-cols-3 gap-0.5 rounded-md border border-white/10 bg-black/40 p-0.5"
                      title="יישור חיתוך 9:16 (Focal Point)"
                    >
                      {(
                        [
                          { label: 'עליון', value: 0.2 },
                          { label: 'מרכז', value: 0.5 },
                          { label: 'תחתון', value: 0.8 },
                        ] as const
                      ).map((opt) => {
                        const activeFocal = scene.focalY ?? 0.5;
                        const isSelected = Math.abs(activeFocal - opt.value) < 0.05;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isExporting}
                            onClick={() =>
                              handleUpdateScene(scene.sceneNumber, { focalY: opt.value })
                            }
                            className={`rounded px-1 py-0.5 text-[9px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                              isSelected
                                ? 'bg-amber-400 text-slate-950'
                                : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN STUDIO WORKSPACE: Tabbed Controls + Sticky 9:16 Preview */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        {/* Left/Right (RTL start): Clean Tabbed Panel */}
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="הגדרות הסטודיו"
            className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-1.5"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer sm:flex-none ${
                    isActive
                      ? 'bg-cyan-400/20 text-cyan-100 border border-cyan-400/40'
                      : 'border border-transparent text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: SCENES & RETENTION SCORE */}
          {activeTab === 'scenes' && (
            <div className="space-y-4">
              {/* Retention Score Card */}
              <div className="rounded-xl border border-amber-400/25 bg-gradient-to-l from-amber-500/8 via-slate-950/80 to-cyan-500/8 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 font-mono text-sm font-black text-amber-200">
                      {retention.totalScore}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Gauge className="h-4 w-4 text-amber-300" />
                        <h3 className="text-sm font-bold text-white">
                          מדד שימור צפיות ({retention.grade})
                        </h3>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        קצב: <span className="font-mono text-zinc-200">{retention.wordsPerSec}</span> מילים/שנ׳ (יעד 2.6–3.2) · אורך: <span className="font-mono text-zinc-200">{retention.effectiveDurationSec}s</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    id="auto-optimize-btn"
                    disabled={isExporting}
                    onClick={handleAutoOptimize}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/45 bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-100 transition-colors hover:bg-amber-400/30 disabled:opacity-50 cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>שפר Hook וקצב אוטומטית</span>
                  </button>
                </div>

                {/* 1-Click Viral Script Enhancers */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    id="enhancer-hook-btn"
                    disabled={isExporting}
                    onClick={handleSharpenHook}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-1.5 text-[11px] font-bold text-cyan-100 transition-colors hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <Zap className="h-3 w-3" />
                    <span>חדד Hook</span>
                  </button>
                  <button
                    type="button"
                    id="enhancer-pace-btn"
                    disabled={isExporting}
                    onClick={handleTightenPacing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/35 bg-purple-500/12 px-2.5 py-1.5 text-[11px] font-bold text-purple-100 transition-colors hover:bg-purple-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <Gauge className="h-3 w-3" />
                    <span>קצב מהיר יותר</span>
                  </button>
                  <button
                    type="button"
                    id="enhancer-loop-btn"
                    disabled={isExporting}
                    onClick={handleStrengthenLoop}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition-colors hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>חזק Loop סיום</span>
                  </button>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      retention.totalScore >= 85
                        ? 'bg-gradient-to-l from-emerald-400 to-cyan-400'
                        : retention.totalScore >= 65
                          ? 'bg-gradient-to-l from-amber-400 to-cyan-400'
                          : 'bg-gradient-to-l from-rose-400 to-amber-400'
                    }`}
                    style={{ width: `${retention.totalScore}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                  <div className="rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-center">
                    <span className="block text-zinc-400">Hook</span>
                    <span className="font-mono font-bold text-cyan-200">{retention.hookScore}/30</span>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-center">
                    <span className="block text-zinc-400">קצב מילים</span>
                    <span className="font-mono font-bold text-purple-200">{retention.paceScore}/25</span>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-center">
                    <span className="block text-zinc-400">אורך Shorts</span>
                    <span className="font-mono font-bold text-amber-200">{retention.durationScore}/25</span>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-center">
                    <span className="block text-zinc-400">סיום Loop</span>
                    <span className="font-mono font-bold text-emerald-200">{retention.loopScore}/20</span>
                  </div>
                </div>

                <ul className="space-y-1 text-[11px] leading-relaxed text-zinc-300">
                  {retention.tipsHebrew.map((tip) => (
                    <li key={tip} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick Scene Editor */}
              <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">
                    עורך סצנות מהיר ({effectiveDurationSec} שנ׳ ב-{narrationSpeed}x)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleResetScript}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-white/25 hover:text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Undo2 className="h-3 w-3" />
                      <span>אפס</span>
                    </button>
                    <CopyButton text={shortData.fullScriptEnglish} label="העתק תסריט" size="xs" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {shortData.scenes.map((scene) => {
                    const isEditing = editingSceneNumber === scene.sceneNumber;
                    const defaultIcon: SceneIconType =
                      scene.sceneNumber === 1
                        ? 'lightning'
                        : scene.sceneNumber === 2
                          ? 'radar'
                          : scene.sceneNumber === 3
                            ? 'prism'
                            : 'loop';

                    return (
                      <div
                        key={scene.sceneNumber}
                        className={`rounded-lg border p-3 transition-colors ${
                          isEditing
                            ? 'border-cyan-400/60 bg-cyan-500/8 sm:col-span-2'
                            : 'border-white/8 bg-black/35 hover:border-white/20'
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <span dir="ltr" className="font-semibold text-cyan-300">
                            {scene.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{scene.durationSec}s</span>
                            <button
                              type="button"
                              disabled={isExporting}
                              onClick={() =>
                                setEditingSceneNumber(isEditing ? null : scene.sceneNumber)
                              }
                              className="inline-flex items-center gap-1 rounded border border-white/12 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:border-cyan-400/40 hover:text-cyan-100 cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>{isEditing ? 'סגור' : 'ערוך'}</span>
                            </button>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="mt-2 space-y-2.5">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <div>
                                <label className="mb-1 block text-[10px] text-zinc-400">
                                  כותרת קצרה
                                </label>
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={scene.label}
                                  onChange={(e) =>
                                    handleUpdateScene(scene.sceneNumber, { label: e.target.value })
                                  }
                                  className="w-full rounded-lg border border-white/12 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[10px] text-zinc-400">
                                  אייקון וקטורי
                                </label>
                                <select
                                  value={scene.iconType ?? defaultIcon}
                                  onChange={(e) =>
                                    handleUpdateScene(scene.sceneNumber, {
                                      iconType: e.target.value as SceneIconType,
                                    })
                                  }
                                  className="w-full rounded-lg border border-white/12 bg-slate-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-cyan-400/60 focus:outline-none"
                                >
                                  {SCENE_ICON_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-[10px] text-zinc-400">
                                  משך (שניות)
                                </label>
                                <input
                                  type="number"
                                  min={1.5}
                                  max={20}
                                  step={0.2}
                                  value={scene.durationSec}
                                  onChange={(e) =>
                                    handleUpdateScene(scene.sceneNumber, {
                                      durationSec: Number(e.target.value),
                                    })
                                  }
                                  className="w-full rounded-lg border border-white/12 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                                />
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              dir="ltr"
                              value={scene.text}
                              onChange={(e) =>
                                handleUpdateScene(scene.sceneNumber, { text: e.target.value })
                              }
                              className="w-full rounded-lg border border-white/12 bg-slate-950 px-3 py-2 text-left text-xs leading-relaxed text-white focus:border-cyan-400/60 focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-white/12 bg-black/30 px-2.5 py-2">
                              <div className="flex items-center gap-2">
                                {sceneBgUrls[scene.sceneNumber] ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={sceneBgUrls[scene.sceneNumber]}
                                    alt={`רקע סצנה ${scene.sceneNumber}`}
                                    className="h-8 w-8 rounded object-cover border border-white/15"
                                  />
                                ) : (
                                  <ImagePlus className="h-4 w-4 text-cyan-300" />
                                )}
                                <span className="text-[11px] text-zinc-300">
                                  {sceneBgUrls[scene.sceneNumber]
                                    ? 'תמונת רקע מותאמת לסצנה (Ken Burns פעיל)'
                                    : 'אופציונלי: תמונת רקע ייחודית לסצנה זו'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={Boolean(regeneratingScenes[scene.sceneNumber]) || isExporting}
                                  onClick={() => void handleRegenerateSceneImage(scene.sceneNumber)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-100 hover:bg-amber-500/25 disabled:opacity-50"
                                >
                                  {regeneratingScenes[scene.sceneNumber] ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <RotateCcw className="h-3 w-3" />
                                  )}
                                  <span>החלף תמונה</span>
                                </button>
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-500/25">
                                  <Upload className="h-3 w-3" />
                                  <span>העלה תמונה</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleSceneImageUpload(scene.sceneNumber, file);
                                      e.currentTarget.value = '';
                                    }}
                                  />
                                </label>
                                {sceneBgUrls[scene.sceneNumber] && (
                                  <button
                                    type="button"
                                    onClick={() => handleClearSceneBg(scene.sceneNumber)}
                                    className="rounded-md border border-white/12 bg-zinc-900 p-1 text-zinc-400 hover:text-rose-200 cursor-pointer"
                                    aria-label="הסר תמונה"
                                    title="הסר תמונה"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p
                              dir="ltr"
                              onClick={() => !isExporting && setEditingSceneNumber(scene.sceneNumber)}
                              className="cursor-pointer text-left text-xs leading-relaxed text-zinc-100"
                            >
                              {scene.text}
                            </p>
                            <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-1.5">
                              <div className="flex items-center gap-1.5">
                                {sceneBgUrls[scene.sceneNumber] ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={sceneBgUrls[scene.sceneNumber]}
                                    alt={`סצנה ${scene.sceneNumber}`}
                                    className="h-6 w-4 rounded object-cover border border-white/15"
                                  />
                                ) : null}
                                <span className="text-[10px] text-zinc-500">
                                  {sceneBgUrls[scene.sceneNumber] ? 'תמונה מוכנה' : 'רקע אוטומטי'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isExporting}
                                  onClick={() => void handlePlaySingleScene(scene)}
                                  title="השמע סצנה זו"
                                  aria-label={`השמע סצנה ${scene.sceneNumber}`}
                                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium disabled:opacity-50 cursor-pointer transition-colors ${
                                    previewingSceneNumber === scene.sceneNumber
                                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                      : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/22'
                                  }`}
                                >
                                  {previewingSceneNumber === scene.sceneNumber ? (
                                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                  ) : (
                                    <Volume2 className="h-2.5 w-2.5" />
                                  )}
                                  <span>השמע סצנה</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(regeneratingScenes[scene.sceneNumber]) || isExporting}
                                  onClick={() => void handleRegenerateSceneImage(scene.sceneNumber)}
                                  className="inline-flex items-center gap-1 rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
                                >
                                  {regeneratingScenes[scene.sceneNumber] ? (
                                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                  ) : (
                                    <RotateCcw className="h-2.5 w-2.5" />
                                  )}
                                  <span>החלף תמונה</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AUDIO MIXER */}
          {activeTab === 'audio' && (
            <div className="rounded-xl border border-purple-400/20 bg-slate-950/75 p-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-cyan-300" />
                  <span className="text-sm font-bold text-white">קול קריינות (אנגלית)</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={voice}
                    onChange={(e) => {
                      setVoice(e.target.value as VoiceId);
                      ttsArrayBufferRef.current = null;
                    }}
                    disabled={isGenerating || isExporting}
                    aria-label="בחירת קול קריינות"
                    className="rounded-lg border border-white/12 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 focus:border-cyan-400/60 focus:outline-none"
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    id="test-voice-btn"
                    dir="ltr"
                    disabled={isTestingVoice || isExporting}
                    onClick={() => void handleTestVoice()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    {isTestingVoice ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isTestingVoice ? 'Playing...' : 'Test Voice'}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    <Music className="h-3.5 w-3.5 text-purple-300" />
                    <span>מוזיקת רקע (Audio Ducking אוטומטי):</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      id="toggle-waveform-btn"
                      disabled={isExporting}
                      onClick={() => setShowWaveform((v) => !v)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        showWaveform
                          ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                          : 'border-white/10 bg-white/5 text-zinc-400'
                      }`}
                    >
                      גלי קול (Waveform): {showWaveform ? 'פעיל' : 'כבוי'}
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => setSfxEnabled((v) => !v)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        sfxEnabled
                          ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/10 bg-white/5 text-zinc-400'
                      }`}
                    >
                      Whoosh &amp; Pop: {sfxEnabled ? 'פעיל' : 'כבוי'}
                    </button>
                    <button
                      type="button"
                      id="toggle-loop-cta-btn"
                      disabled={isExporting}
                      onClick={() => setShowLoopCta((v) => !v)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        showLoopCta
                          ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
                          : 'border-white/10 bg-white/5 text-zinc-400'
                      }`}
                    >
                      Loop CTA: {showLoopCta ? 'פעיל' : 'כבוי'}
                    </button>
                    <div
                      className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-black/40 px-2 py-0.5"
                      title="תגית סדרה בפינה העליונה ובכותרת ה-YouTube"
                    >
                      <span className="text-[10px] font-semibold text-amber-200">תגית סדרה:</span>
                      {(
                        [
                          { label: 'ללא', value: '' },
                          { label: 'Part 1', value: 'Part 1' },
                          { label: 'Part 2', value: 'Part 2' },
                          { label: 'Part 3', value: 'Part 3' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={isExporting}
                          onClick={() => setSeriesPart(opt.value)}
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                            seriesPart === opt.value
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {MUSIC_MOODS.map((m) => {
                    const active = musicMood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isExporting}
                        onClick={() => setMusicMood(m.id)}
                        className={`rounded-xl border px-3 py-2.5 text-right transition-all cursor-pointer ${
                          active
                            ? 'border-purple-400/70 bg-purple-500/20 text-purple-100'
                            : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <span dir="ltr" className="block text-right text-xs font-bold">
                          {m.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-zinc-400">
                          {m.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3 sm:items-end">
                <div>
                  <span className="mb-1.5 block text-[11px] text-zinc-400">
                    מהירות קריינות ({effectiveDurationSec}s):
                  </span>
                  <div className="flex gap-1">
                    {NARRATION_SPEEDS.map((spd) => {
                      const active = narrationSpeed === spd;
                      return (
                        <button
                          key={spd}
                          type="button"
                          dir="ltr"
                          disabled={isExporting}
                          onClick={() => {
                            setNarrationSpeed(spd);
                            setCurrentTime(0);
                            if (isPlaying) {
                              setIsPlaying(false);
                              stopAllAudio();
                            }
                          }}
                          className={`flex-1 rounded-lg border py-1.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                              : 'border-white/10 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {spd}x
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>עוצמת מוזיקה</span>
                    <span className="font-mono text-zinc-200">
                      {Math.round(musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={musicVolume}
                    disabled={isExporting || musicMood === 'voice_only'}
                    onChange={(e) => setMusicVolume(Number(e.target.value))}
                    aria-label="עוצמת מוזיקת רקע"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-purple-400 disabled:opacity-40"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>עוצמת קריינות</span>
                    <span className="font-mono text-zinc-200">
                      {Math.round(voiceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.4}
                    step={0.05}
                    value={voiceVolume}
                    disabled={isExporting}
                    onChange={(e) => setVoiceVolume(Number(e.target.value))}
                    aria-label="עוצמת קריינות"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-cyan-400 disabled:opacity-40"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>עוצמת אפקטים (SFX · Hook Chord)</span>
                    <span className="font-mono text-zinc-200">
                      {Math.round(sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    id="sfx-volume-slider"
                    min={0}
                    max={1}
                    step={0.05}
                    value={sfxVolume}
                    disabled={isExporting || !sfxEnabled}
                    onChange={(e) => setSfxVolume(Number(e.target.value))}
                    aria-label="עוצמת אפקטי מעבר וסאונד"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-400 disabled:opacity-40"
                  />
                </div>
              </div>

              {/* Cinematic Color Grade LUT Selector */}
              <div className="border-t border-white/10 pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-amber-200">
                    פילטר צבע קולנועי (LUT Color Grade)
                  </span>
                  <span className="text-zinc-400">חל על כל 5 התמונות</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {COLOR_GRADE_OPTIONS.map((lut) => {
                    const active = colorGrade === lut.id;
                    return (
                      <button
                        key={lut.id}
                        type="button"
                        disabled={isExporting}
                        onClick={() => setColorGrade(lut.id)}
                        className={`rounded-xl border px-2.5 py-2 text-right transition-all cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'border-amber-400/75 bg-amber-500/20 text-amber-100 shadow-sm shadow-amber-500/15'
                            : 'border-white/10 bg-black/30 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div dir="ltr" className="text-left text-[11px] font-bold">
                          {lut.label}
                        </div>
                        <div className="text-[10px] text-zinc-400">{lut.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CAPTION STYLE & VISUAL SAFE ZONE */}
          {activeTab === 'style' && (
            <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  סגנון כתוביות ויראליות
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  כל הסגנונות ממוקמים אוטומטית באזור הבטוח של YouTube Shorts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {CAPTION_STYLES.map((st) => {
                  const active = captionStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={isExporting}
                      onClick={() => setCaptionStyle(st.id)}
                      className={`flex flex-col rounded-xl border p-3.5 text-right transition-all cursor-pointer ${
                        active
                          ? 'border-amber-300/70 bg-amber-500/15 shadow-sm shadow-amber-500/10'
                          : 'border-white/10 bg-zinc-900/60 hover:border-white/25'
                      }`}
                    >
                      <span
                        dir="ltr"
                        className={`text-right text-sm font-bold ${
                          active ? 'text-amber-200' : 'text-zinc-100'
                        }`}
                      >
                        {st.label}
                      </span>
                      <span className="mt-1 text-xs text-zinc-400">{st.description}</span>
                    </button>
                  );
                })}
              </div>

              {/* Caption Size & Vertical Y-Position Controls (Auto-Saved + Waveform/Safe-Zone Clamped) */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-cyan-200">
                    גודל כתוביות (Caption Size)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CAPTION_SIZE_OPTIONS.map((opt) => {
                      const active = captionSize === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isExporting}
                          onClick={() => setCaptionSize(opt.id)}
                          className={`rounded-lg border px-2 py-2 text-center transition-all cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-cyan-400/75 bg-cyan-500/20 text-cyan-100'
                              : 'border-white/10 bg-black/30 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          <div dir="ltr" className="text-[11px] font-bold">
                            {opt.label}
                          </div>
                          <div className="text-[9px] text-zinc-400">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-amber-200">
                    מיקום אנכי (ללא חפיפה עם גלי קול)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CAPTION_Y_POS_OPTIONS.map((opt) => {
                      const active = captionYPos === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isExporting}
                          onClick={() => setCaptionYPos(opt.id)}
                          className={`rounded-lg border px-2 py-2 text-center transition-all cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
                              : 'border-white/10 bg-black/30 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          <div dir="ltr" className="text-[11px] font-bold">
                            {opt.label}
                          </div>
                          <div className="text-[9px] text-zinc-400">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Custom Global Background Image (Drag & Drop or Click) */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      תמונת רקע כללית (אופציונלי · אפקט Ken Burns)
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      ברירת המחדל היא רקעים קולנועיים אוטומטיים. ניתן להעלות תמונה משלכם בלחיצה או גרירה.
                    </p>
                  </div>
                  {globalBgUrl && (
                    <button
                      type="button"
                      onClick={handleClearGlobalBg}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/12 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      <span>חזור לרקע אוטומטי</span>
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingBg(true);
                  }}
                  onDragLeave={() => setIsDraggingBg(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingBg(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleGlobalImageUpload(file);
                  }}
                  onClick={() => globalFileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      globalFileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 transition-colors ${
                    isDraggingBg
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-white/15 bg-black/35 hover:border-cyan-400/45 hover:bg-cyan-500/6'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {globalBgUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={globalBgUrl}
                        alt="תמונת רקע כללית"
                        className="h-12 w-9 rounded-lg object-cover border border-white/15"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                        <Upload className="h-4 w-4" />
                      </div>
                    )}
                    <div className="text-right">
                      <p className="text-xs font-semibold text-zinc-100">
                        {globalBgUrl
                          ? 'תמונת רקע פעילה (9:16 cover-fit + Ken Burns)'
                          : 'גררו תמונה לכאן או לחצו לבחירה'}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        PNG / JPG / WEBP · מוצגת עם הצללה עדינה לקריאות מקסימלית
                      </p>
                    </div>
                  </div>
                  <input
                    ref={globalFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleGlobalImageUpload(file);
                      e.currentTarget.value = '';
                    }}
                  />
                </div>
              </div>

              {/* Channel Watermark (persisted in localStorage) */}
              <div className="space-y-1.5 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="channel-watermark-input"
                    className="block text-xs font-bold text-white"
                  >
                    שם הערוץ או הלקוח בווידאו
                  </label>
                  <button
                    type="button"
                    id="toggle-watermark-btn"
                    onClick={() => setShowWatermark((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      showWatermark
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                        : 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {showWatermark ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    <span>
                      {showWatermark ? 'מוצג בווידאו' : 'מוסתר (White-Label)'}
                    </span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="channel-watermark-input"
                    type="text"
                    dir="ltr"
                    maxLength={32}
                    disabled={!showWatermark}
                    value={channelWatermark}
                    onChange={(e) => setChannelWatermark(e.target.value)}
                    placeholder="e.g. @MindBlownShorts"
                    className="flex-1 rounded-xl border border-white/12 bg-slate-950 px-3 py-2 text-left text-xs text-white placeholder:text-zinc-500 focus:border-cyan-400/60 focus:outline-none disabled:opacity-45"
                  />
                  {channelWatermark && (
                    <button
                      type="button"
                      onClick={() => setChannelWatermark('')}
                      className="rounded-xl border border-white/12 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      נקה
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  מחליף את הכיתוב התחתון והפינה העליונה (שמור ב-localStorage). כבו כדי לייצא גרסת White-Label נקייה למכירה ללקוחות.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/35 p-3">
                <span className="text-xs text-zinc-300">
                  רוצים לוודא שכפתורי הלייק והכותרת ביוטיוב לא מסתירים את הטקסט?
                </span>
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    showSafeZone
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                      : 'border-white/15 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {showSafeZone ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showSafeZone ? 'הסתר Safe Zone' : 'הצג Safe Zone'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: MULTI-PLATFORM UPLOAD & SEO (YouTube Shorts | TikTok | Instagram Reels) */}
          {activeTab === 'export' && (
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/6 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-rose-400" />
                  <h3 className="text-sm font-bold text-white">
                    חבילת פרסום רב-פלטפורמות (3-in-1 SEO Pack)
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <CopyButton
                    text={fullYoutubePackText}
                    label="העתק YouTube"
                    size="xs"
                  />
                  <CopyButton
                    text={tiktokPack.copyText}
                    label="העתק ל-TikTok"
                    size="xs"
                  />
                  <CopyButton
                    text={reelsPack.copyText}
                    label="העתק ל-Reels"
                    size="xs"
                  />
                  <button
                    type="button"
                    id="download-srt-tab-btn"
                    onClick={handleDownloadSrt}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>.SRT</span>
                  </button>
                </div>
              </div>

              {/* Platform Tab Switcher */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1">
                {(
                  [
                    { id: 'youtube', label: 'YouTube Shorts', activeCls: 'bg-rose-500/25 text-rose-100 border-rose-400/50' },
                    { id: 'tiktok', label: 'TikTok', activeCls: 'bg-cyan-500/25 text-cyan-100 border-cyan-400/50' },
                    { id: 'reels', label: 'Instagram Reels', activeCls: 'bg-purple-500/25 text-purple-100 border-purple-400/50' },
                  ] as const
                ).map((p) => {
                  const active = seoPlatform === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      id={`seo-platform-${p.id}-btn`}
                      onClick={() => setSeoPlatform(p.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? p.activeCls
                          : 'border-transparent text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {seoPlatform === 'tiktok' && (
                <div className="space-y-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/8 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-cyan-200">
                      מותאם ל-TikTok (כיתוב קצר + האשטאגים ממוקדים)
                    </span>
                    <CopyButton text={tiktokPack.copyText} label="העתק הכל ל-TikTok" size="xs" />
                  </div>
                  <div className="rounded-lg border border-white/10 bg-slate-950/75 p-3">
                    <p dir="ltr" className="whitespace-pre-wrap text-left text-xs text-zinc-100">
                      {tiktokPack.copyText}
                    </p>
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    אורך כיתוב מותאם ({tiktokPack.title.length}/110 תווים) · {tiktokPack.hashtags.length} האשטאגים
                    {affiliateLink.trim() ? ' · כולל קישור Affiliate' : ''}
                  </p>
                </div>
              )}

              {seoPlatform === 'reels' && (
                <div className="space-y-2.5 rounded-xl border border-purple-400/25 bg-purple-500/8 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-purple-200">
                      מותאם ל-Instagram Reels (Hook + קריאה לשמירה ושיתוף)
                    </span>
                    <CopyButton text={reelsPack.copyText} label="העתק הכל ל-Reels" size="xs" />
                  </div>
                  <div className="rounded-lg border border-white/10 bg-slate-950/75 p-3">
                    <p dir="ltr" className="whitespace-pre-wrap text-left text-xs text-zinc-100">
                      {reelsPack.copyText}
                    </p>
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {reelsPack.hashtags.length} האשטאגים רלוונטיים · קריאה לשמירה ושיתוף
                    {affiliateLink.trim() ? ' · כולל קישור Affiliate' : ''}
                  </p>
                </div>
              )}

              <div className={seoPlatform === 'youtube' ? 'space-y-2.5' : 'hidden'}>
                <div className="rounded-lg border border-white/8 bg-black/35 p-3 space-y-2">
                  <span className="block text-[10px] font-semibold text-amber-200">
                    3 כותרות חלופיות לניסוי CTR (EN)
                  </span>
                  {ctrTitles.map((title, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/8 bg-slate-950/70 px-2.5 py-2"
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2">
                        <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                          #{idx + 1}
                        </span>
                        <p dir="ltr" className="truncate text-left text-xs font-semibold text-white">
                          {title}
                        </p>
                      </div>
                      <CopyButton text={title} label="העתק" size="xs" />
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-amber-400/25 bg-amber-500/8 px-3 py-2.5 space-y-1.5">
                  <label
                    htmlFor="affiliate-link-input"
                    className="block text-[10px] font-bold text-amber-200"
                  >
                    קישור Affiliate או מוצר (אופציונלי — משתלב אוטומטית בתיאור וב-Pin Comment)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="affiliate-link-input"
                      type="url"
                      dir="ltr"
                      value={affiliateLink}
                      onChange={(e) => setAffiliateLink(e.target.value)}
                      placeholder="https://your-product-or-affiliate-link.com"
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-left text-xs text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                    />
                    {affiliateLink && (
                      <button
                        type="button"
                        onClick={() => setAffiliateLink('')}
                        className="rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                      >
                        נקה
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] text-zinc-400">
                      תיאור קצר מותאם אלגוריתם (EN)
                    </span>
                    <p dir="ltr" className="whitespace-pre-wrap text-left text-xs text-zinc-200">
                      {effectiveYoutubeDescription}
                    </p>
                  </div>
                  <CopyButton text={effectiveYoutubeDescription} label="העתק" size="xs" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2.5">
                  <div dir="ltr" className="min-w-0 flex-1 text-left font-mono text-xs text-cyan-200">
                    {shortData.youtubeHashtags.join(' ')}
                  </div>
                  <CopyButton
                    text={shortData.youtubeHashtags.join(' ')}
                    label="העתק תגיות"
                    size="xs"
                  />
                </div>

                <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/8 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold text-emerald-200">
                      הודעת Pin Comment לעידוד תגובות ושיתופים (EN)
                    </span>
                    <p dir="ltr" className="text-left text-xs text-zinc-100">
                      {pinnedCommentCta}
                    </p>
                  </div>
                  <CopyButton text={pinnedCommentCta} label="העתק תגובה" size="xs" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* STICKY 9:16 VERTICAL PREVIEW + DIRECT EXPORT BAR */}
        <div className="flex flex-col items-center lg:sticky lg:top-24">
          {/* Quick Hook A / B / C Switcher Bar */}
          {shortData.hooks && shortData.hooks.length > 0 && (
            <div className="mb-3 w-full max-w-[320px] rounded-xl border border-white/10 bg-slate-950/80 p-2">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-semibold text-zinc-400">
                <span>בדיקת Hook מהירה (A/B/C):</span>
                <span dir="ltr" className="font-mono text-cyan-300">
                  Active: {shortData.activeHookId ?? 'A'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {shortData.hooks.map((h) => {
                  const isActive = (shortData.activeHookId ?? 'A') === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      id={`hook-switch-${h.id}`}
                      disabled={isExporting}
                      onClick={() => handleSelectHook(h.id)}
                      title={h.text}
                      className={`rounded-lg border py-1.5 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                        isActive
                          ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 shadow-sm shadow-cyan-500/20'
                          : 'border-white/10 bg-zinc-900/70 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                      }`}
                    >
                      Hook {h.id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="relative w-full max-w-[300px] overflow-hidden rounded-[2rem] border-4 border-zinc-800 bg-slate-950 shadow-2xl shadow-cyan-500/10">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="block aspect-[9/16] w-full bg-slate-950"
            />
            {showSafeZone && (
              <ShortsSafeZoneOverlay title={shortData.youtubeTitle} />
            )}
          </div>

          {/* Interactive Timeline Scrubber with 5 Scene Markers */}
          <div className="mt-3 w-full max-w-[300px] rounded-xl border border-white/10 bg-slate-950/85 px-3 py-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-300">
              <span>
                {formatTimeMMSS(currentTime)} <span className="text-zinc-500">מתוך</span>{' '}
                {formatTimeMMSS(effectiveDurationSec)}
              </span>
              <span className="text-zinc-500">Space · ←/→</span>
            </div>

            <div className="relative flex items-center" dir="ltr">
              <input
                type="range"
                id="timeline-scrubber"
                min={0}
                max={Math.max(0.1, effectiveDurationSec)}
                step={0.05}
                value={Math.min(currentTime, Math.max(0.1, effectiveDurationSec))}
                disabled={isExporting}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="ציר זמן תצוגה מקדימה"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-cyan-400 disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-5 gap-1" dir="ltr">
              {sceneOffsets.map((so) => {
                const isActive = currentTime >= so.startSec && currentTime < so.endSec;
                return (
                  <button
                    key={so.sceneNumber}
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleJumpToScene(so.sceneNumber)}
                    title={`Jump to Scene ${so.sceneNumber} (${formatTimeMMSS(so.startSec)})`}
                    className={`rounded-md border px-1 py-0.5 font-mono text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                      isActive
                        ? 'border-cyan-400/70 bg-cyan-500/25 text-cyan-100'
                        : 'border-white/10 bg-white/5 text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    S{so.sceneNumber}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Playback + Safe Zone Toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  <span>השהה</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-300" />
                  <span>נגן</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleReplay()}
              disabled={isExporting}
              aria-label="נגן מההתחלה"
              title="נגן מההתחלה"
              className="rounded-xl border border-white/15 bg-zinc-900 p-2 text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (soundEnabled) stopAllAudio();
                setSoundEnabled((v) => !v);
              }}
              aria-label={soundEnabled ? 'השתק אודיו' : 'הפעל אודיו'}
              title={soundEnabled ? 'השתק אודיו' : 'הפעל אודיו'}
              className="rounded-xl border border-white/15 bg-zinc-900 p-2 text-zinc-200 transition-colors hover:bg-zinc-800 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
              )}
            </button>

            <button
              type="button"
              id="toggle-safe-zone-btn"
              onClick={() => setShowSafeZone((v) => !v)}
              title="תצוגת Safe Zone (לא מיוצאת לווידאו)"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                showSafeZone
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                  : 'border-white/15 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {showSafeZone ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>Safe Zone</span>
            </button>
          </div>

          {/* Direct Export Actions Card */}
          <div className="mt-3.5 w-full max-w-[320px] rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-3 space-y-2.5">
            {(() => {
              const durSec = Math.round(effectiveDurationSec);
              const isTooLong = durSec > 55;
              const isTooShort = durSec < 15;
              const badgeCls = isTooLong
                ? 'border-rose-400/45 bg-rose-500/15 text-rose-100'
                : isTooShort
                  ? 'border-amber-400/45 bg-amber-500/15 text-amber-100'
                  : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100';
              const badgeMsg = isTooLong
                ? `${durSec} שנ׳ — ארוך מ-55 שנ׳, מומלץ לקצר`
                : isTooShort
                  ? `${durSec} שנ׳ — קצר מ-15 שנ׳, מומלץ להאריך`
                  : `${durSec} שנ׳ — מושלם ל-Shorts`;
              return (
                <div
                  id="expected-duration-badge"
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${badgeCls}`}
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{badgeMsg}</span>
                </div>
              );
            })()}
            <button
              type="button"
              id="export-video-btn"
              disabled={isExporting}
              onClick={() => void handleExportVideo()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{isExporting ? `מייצא... ${exportProgress}%` : 'הורד וידאו מוכן (HD)'}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                id="download-thumbnail-btn"
                disabled={isExporting}
                onClick={() => handleDownloadThumbnail('A')}
                title="Big Bold Hook over Scene 1"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/22 disabled:opacity-50 cursor-pointer"
              >
                <ImageDown className="h-3.5 w-3.5" />
                <span>Thumb A (Bold)</span>
              </button>
              <button
                type="button"
                id="download-thumbnail-b-btn"
                disabled={isExporting}
                onClick={() => handleDownloadThumbnail('B')}
                title="Split Drama with glowing top ribbon"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2 py-1.5 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/22 disabled:opacity-50 cursor-pointer"
              >
                <ImageDown className="h-3.5 w-3.5" />
                <span>Thumb B (Drama)</span>
              </button>
            </div>

            <button
              type="button"
              id="download-srt-btn"
              disabled={isExporting}
              onClick={handleDownloadSrt}
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-white/15 bg-zinc-900 px-2 py-1.5 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-amber-300" />
              <span>הורד כתוביות SRT</span>
            </button>

            <button
              type="button"
              id="download-delivery-brief-btn"
              disabled={isExporting}
              onClick={handleDownloadDeliveryBrief}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2 py-1.5 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/22 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>הורד חבילת מסירה (Delivery Brief TXT)</span>
            </button>

            {(isExporting || exportProgress > 0) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-200">
                  <span className="font-mono font-bold">{exportProgress}%</span>
                  {isExporting && exportEtaSec !== null && (
                    <span className="text-zinc-300">
                      זמן משוער נותר: <strong className="font-mono">~{exportEtaSec}s</strong>
                    </span>
                  )}
                  {isExporting && (
                    <button
                      type="button"
                      id="cancel-export-btn"
                      onClick={handleCancelExport}
                      className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                    >
                      ביטול ייצוא
                    </button>
                  )}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-400 transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}

            {exportStatus && (
              <p className="text-center text-[11px] text-emerald-200">{exportStatus}</p>
            )}

            {lastExportMeta && (
              <div
                dir="ltr"
                className="flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-black/40 px-2.5 py-1.5 font-mono text-[10px] text-emerald-100"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                <span>{lastExportMeta.resolution}</span>
                <span>·</span>
                <span>
                  {lastExportMeta.format} ({lastExportMeta.codecLabel})
                </span>
                <span>·</span>
                <span>{lastExportMeta.sizeLabel}</span>
              </div>
            )}

            {exportedVideoUrl && (
              <div
                ref={exportedPreviewRef}
                className="space-y-2 rounded-xl border border-emerald-400/45 bg-black/55 p-2.5 shadow-lg shadow-emerald-500/10"
              >
                <p className="text-center text-[11px] font-bold text-emerald-200">
                  צפה בקובץ שיוצא לפני העלאה
                </p>
                <video
                  src={exportedVideoUrl}
                  controls
                  playsInline
                  className="mx-auto block aspect-[9/16] max-h-[340px] w-full rounded-lg bg-black"
                />
                <a
                  href={exportedVideoUrl}
                  download={lastExportMeta?.filename || 'agent-city-short-1080x1920.webm'}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/25 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>הורדה ישירה של הקובץ המוכן</span>
                </a>
                <button
                  type="button"
                  id="download-full-bundle-btn"
                  onClick={handleDownloadFullBundle}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/18 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/28 cursor-pointer transition-colors"
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  <span>הורד חבילת העלאה מלאה (וידאו + PNG + SRT)</span>
                </button>
                <button
                  type="button"
                  id="next-viral-short-btn"
                  disabled={isGenerating || isExporting || autoProduceStep > 0}
                  onClick={handleNextViralShort}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/45 bg-gradient-to-l from-amber-400 to-orange-400 px-3 py-2 text-[11px] font-black text-slate-950 hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>הסרטון הבא (Next Viral Short)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Batch Shorts Queue — Daily 3 / Weekly 5 Viral Shorts (localStorage) */}
      <div className="mt-6 border-t border-white/10 pt-5 space-y-3">
        {/* Upload Streak & Weekly Monetization Goal Tracker */}
        {(() => {
          const uploadedCount = channelStats.uploadedCount;
          const pct = Math.min(100, Math.round((uploadedCount / WEEKLY_UPLOAD_GOAL) * 100));
          return (
            <div className="rounded-xl border border-emerald-400/25 bg-gradient-to-l from-emerald-500/10 via-slate-950/75 to-cyan-500/8 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-emerald-100">
                    יעד ערוץ לרווחים
                  </span>
                  <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                    {uploadedCount} / {WEEKLY_UPLOAD_GOAL} הועלו השבוע
                  </span>
                  <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    🔥 רצף העלאות: {uploadStreak.count}{' '}
                    {uploadStreak.count === 1 ? 'יום' : 'ימים'}
                  </span>
                </div>
                <button
                  type="button"
                  id="export-history-backup-btn"
                  onClick={handleExportFullBackupJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>גיבוי היסטוריה (JSON)</span>
                </button>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-300 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-400">
                {uploadedCount >= WEEKLY_UPLOAD_GOAL
                  ? 'מעולה! עמדתם ביעד השבועי של 7 סרטונים — המשיכו כך כדי לצבור מומנטום באלגוריתם.'
                  : `עוד ${WEEKLY_UPLOAD_GOAL - uploadedCount} סרטונים ליעד השבועי (7/7) לשמירה על עקביות העלאות.`}
              </p>
            </div>
          );
        })()}

        {/* Compact Channel Stats Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/8 px-3 py-2 text-center">
            <span className="block text-[10px] font-semibold text-cyan-200/80">
              סה״כ יוצאו
            </span>
            <span className="font-mono text-base font-black text-cyan-100">
              {channelStats.exportedCount}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/8 px-3 py-2 text-center">
            <span className="block text-[10px] font-semibold text-emerald-200/80">
              הועלו ליוטיוב
            </span>
            <span className="font-mono text-base font-black text-emerald-100">
              {channelStats.uploadedCount}
            </span>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-500/8 px-3 py-2 text-center">
            <span className="block text-[10px] font-semibold text-amber-200/80">
              ממוצע Retention
            </span>
            <span className="font-mono text-base font-black text-amber-100">
              {channelStats.recentCount > 0 ? `${channelStats.avgRetention}/100` : '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays className="h-4 w-4 text-amber-300" />
            <h3 className="text-sm font-bold text-white">
              תור יומי / שבועי של סרטונים מוכנים להעלאה (Batch Shorts Queue)
            </h3>
            {dailyQueue.length > 0 && (
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                {dailyQueue.filter((q) => q.status === 'uploaded').length}/{dailyQueue.length} הועלו
                ליוטיוב
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="prepare-daily-queue-btn"
              disabled={isPreparingQueue || isGenerating || isExporting}
              onClick={() => void handlePrepareDailyQueue(3)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-gradient-to-l from-amber-400 to-orange-400 px-3 py-2 text-xs font-black text-slate-950 shadow-md shadow-amber-500/15 hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all"
            >
              {isPreparingQueue ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{isPreparingQueue ? 'מכין תור...' : 'תור 3 סרטונים'}</span>
            </button>
            <button
              type="button"
              id="prepare-weekly-queue-btn"
              disabled={isPreparingQueue || isGenerating || isExporting}
              onClick={() => void handlePrepareDailyQueue(5)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer transition-all"
            >
              {isPreparingQueue ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CalendarDays className="h-3.5 w-3.5" />
              )}
              <span>תור שבועי (5 סרטונים)</span>
            </button>
          </div>
        </div>

        {dailyQueue.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
            <input
              type="text"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              placeholder="חפש נושא או כותרת בתור..."
              className="min-w-[160px] flex-1 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-cyan-400/50 focus:outline-none"
            />
            <select
              value={queueCategoryFilter}
              onChange={(e) => setQueueCategoryFilter(e.target.value)}
              className="rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-cyan-400/50 focus:outline-none"
            >
              <option value="ALL">כל הקטגוריות</option>
              {VIRAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="button"
              id="export-queue-json-btn"
              onClick={handleExportQueueJson}
              className="inline-flex items-center gap-1 rounded-lg border border-purple-400/35 bg-purple-500/15 px-2.5 py-1.5 text-[11px] font-bold text-purple-100 hover:bg-purple-500/25 cursor-pointer"
            >
              <Download className="h-3 w-3" />
              <span>ייצא JSON</span>
            </button>
            <CopyButton text={queuePlanText} label="העתק טקסט" size="xs" />
          </div>
        )}

        {dailyQueue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-400/20 bg-slate-950/40 px-4 py-4 text-center text-xs text-zinc-400">
            בחרו &quot;תור 3 סרטונים&quot; או &quot;תור שבועי (5 סרטונים)&quot; כדי להפיק מראש
            רעיונות ויראליים מקטגוריות שונות (ללא כפילויות מול ההיסטוריה) ולעקוב אחר סטטוס ההעלאה.
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-4 text-center text-xs text-zinc-400">
            לא נמצאו סרטונים בתור שמתאימים לחיפוש או לסינון הקטגוריה.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-3 ${
              filteredQueue.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-3'
            }`}
          >
            {filteredQueue.map((item, idx) => {
              const isSelected = activeQueueId === item.id;
              const statusTone =
                item.status === 'uploaded'
                  ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                  : item.status === 'exported'
                    ? 'border-cyan-400/40 bg-cyan-500/12 text-cyan-200'
                    : 'border-white/15 bg-white/5 text-zinc-300';

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? 'border-amber-400/60 bg-amber-500/10 shadow-md shadow-amber-500/10'
                      : 'border-white/10 bg-slate-950/65 hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                        #{idx + 1} · {item.shortData.category}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusTone}`}
                      >
                        {QUEUE_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    <p
                      dir="ltr"
                      className="line-clamp-2 text-left text-xs font-bold text-white"
                    >
                      {item.shortData.titleEnglish || item.shortData.topic}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      {(['draft', 'exported', 'uploaded'] as DailyQueueStatus[]).map((st) => {
                        const active = item.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleUpdateQueueStatus(item.id, st)}
                            className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? st === 'uploaded'
                                  ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                                  : st === 'exported'
                                    ? 'border-cyan-400/60 bg-cyan-500/25 text-cyan-100'
                                    : 'border-amber-400/50 bg-amber-500/20 text-amber-100'
                                : 'border-white/10 bg-black/30 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {QUEUE_STATUS_LABELS[st]}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={isGenerating || isExporting}
                      onClick={() => handleLoadQueueItem(item)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/15 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <Play className="h-3 w-3" />
                      <span>{isSelected ? 'נטען בסטודיו' : 'עבור לסרטון זה'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible Quick Upload Guide for YouTube Shorts */}
      <div className="mt-4 rounded-xl border border-rose-400/25 bg-rose-500/5 overflow-hidden">
        <button
          type="button"
          id="toggle-upload-guide-btn"
          onClick={() => setShowUploadGuide((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-right hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-white">
            <ListChecks className="h-4 w-4 text-rose-300" />
            <span>מדריך מהיר להעלאה ל-YouTube Shorts (4 צעדים)</span>
          </span>
          {showUploadGuide ? (
            <ChevronUp className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {showUploadGuide && (
          <div className="border-t border-white/10 bg-slate-950/65 p-3.5 space-y-2">
            {[
              {
                num: 1,
                title: 'בחירת כותרת A או B לניסוי CTR',
                desc: 'העתיקו אחת מ-3 הכותרות בלשונית "הפצה ו-SEO" (קצרה, מסקרנת ובאנגלית טבעית).',
              },
              {
                num: 2,
                title: 'העלאת קובץ הכתוביות SRT',
                desc: 'ב-YouTube Studio העלו את קובץ ה-.SRT שהורדתם כדי לשפר SEO וזמן צפייה.',
              },
              {
                num: 3,
                title: 'הדבקת ה-Pin Comment',
                desc: 'מיד לאחר הפרסום הדביקו ונעצו את הודעת ה-Pin Comment כדי להניע תגובות ושיתופים.',
              },
              {
                num: 4,
                title: 'בחירת פריים Hook חד',
                desc: 'בחרו את הפריים הפותח של ה-Hook (או העלו את ה-Thumbnail PNG) לתצוגה מקדימה חזקה.',
              },
            ].map((step) => {
              const checked = Boolean(guideChecked[step.num]);
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() =>
                    setGuideChecked((prev) => ({ ...prev, [step.num]: !prev[step.num] }))
                  }
                  className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-right transition-colors cursor-pointer ${
                    checked
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                      : 'border-white/10 bg-black/30 text-zinc-200 hover:border-white/25'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-black ${
                      checked
                        ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                        : 'border-white/25 bg-slate-900 text-zinc-300'
                    }`}
                  >
                    {checked ? <Check className="h-3 w-3" /> : step.num}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block text-xs font-bold ${
                        checked ? 'line-through opacity-80' : ''
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="block text-[11px] text-zinc-400">{step.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact 4-Image Picker Modal */}
      {pickerSceneNumber !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPickerSceneNumber(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-cyan-400/35 bg-slate-950 p-4 shadow-2xl shadow-black/70 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Images className="h-4 w-4 text-cyan-300" />
                <h4 className="text-sm font-bold text-white">
                  בחירת תמונה לסצנה #{pickerSceneNumber} (4 מועמדים אמיתיים)
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPickerSceneNumber(null)}
                aria-label="סגור בורר תמונות"
                className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pickerLoading ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-xs text-cyan-200">
                <Loader2 className="h-6 w-6 animate-spin text-cyan-300" />
                <span>מאתר 4 תמונות אמיתיות (AI-Flux / NASA / Wikipedia)...</span>
              </div>
            ) : pickerOptions.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-400">
                לא נמצאו חלופות כרגע. נסו לסגור וללחוץ שוב.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pickerOptions.map((cand) => {
                  const isApplying = pickerApplyingId === cand.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      disabled={Boolean(pickerApplyingId)}
                      onClick={() => void handleSelectImageCandidate(cand)}
                      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-900 text-right transition-all hover:border-cyan-400/70 hover:shadow-lg hover:shadow-cyan-500/15 disabled:opacity-60 cursor-pointer"
                    >
                      <div className="relative aspect-[9/16] w-full overflow-hidden bg-slate-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cand.url}
                          alt={cand.label}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {isApplying && (
                          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70">
                            <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-1.5 pt-5">
                          <span
                            dir="ltr"
                            className="inline-block max-w-full truncate rounded border border-emerald-400/35 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-200"
                          >
                            {cand.source}
                          </span>
                        </div>
                      </div>
                      <span
                        dir="ltr"
                        className="truncate px-2 py-1.5 text-left text-[10px] font-medium text-zinc-200"
                      >
                        {cand.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saved Recent Shorts History (localStorage) */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-cyan-300" />
            <h3 className="text-sm font-bold text-white">
              היסטוריית סרטונים שמורה (Recent Shorts · {recentShorts.length})
            </h3>
          </div>
          <span className="text-[11px] text-zinc-500">
            נשמר אוטומטית בדפדפן (localStorage) כולל קול, מוזיקה וסגנון כתוביות
          </span>
        </div>

        {recentShorts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/12 bg-slate-950/40 px-4 py-5 text-center text-xs text-zinc-500">
            עדיין לא נוצרו סרטונים. לחצו על &quot;Generate Full English Short&quot; או &quot;הפתע אותי&quot; כדי לשמור כאן אוטומטית.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentShorts.map((entry) => {
              const savedDate = new Date(entry.savedAt).toLocaleString('he-IL', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-slate-950/75 p-3 transition-colors hover:border-cyan-400/35"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-400">
                      <span dir="ltr" className="rounded bg-white/8 px-1.5 py-0.5 text-cyan-200">
                        {entry.shortData.category}
                      </span>
                      <span>{savedDate}</span>
                    </div>
                    <p
                      dir="ltr"
                      className="mt-1.5 truncate text-left text-xs font-bold text-white"
                    >
                      {entry.shortData.titleEnglish}
                    </p>
                    <p className="mt-0.5 text-[10px] text-zinc-500">
                      {entry.voice} · {entry.musicMood} · {entry.captionStyle} · {entry.narrationSpeed}x
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleRecentPlatform(entry.id, 'youtube')}
                        className={`rounded-full border px-2 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                          entry.uploadedYouTube
                            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                            : 'border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {entry.uploadedYouTube ? '✓ ' : ''}יוטיוב
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleRecentPlatform(entry.id, 'tiktok')}
                        className={`rounded-full border px-2 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                          entry.uploadedTikTok
                            ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                            : 'border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {entry.uploadedTikTok ? '✓ ' : ''}TikTok
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleRecentPlatform(entry.id, 'reels')}
                        className={`rounded-full border px-2 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                          entry.uploadedReels
                            ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                            : 'border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {entry.uploadedReels ? '✓ ' : ''}Reels
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 border-t border-white/8 pt-2">
                    <button
                      type="button"
                      onClick={() => handleLoadRecent(entry)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      <span>טען</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateRecent(entry)}
                      aria-label="שכפל סרטון"
                      title="שכפל"
                      className="rounded-lg border border-white/10 bg-zinc-900 p-1.5 text-zinc-300 hover:border-white/25 hover:text-white cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecent(entry.id)}
                      aria-label="מחק סרטון"
                      title="מחק"
                      className="rounded-lg border border-white/10 bg-zinc-900 p-1.5 text-zinc-400 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
