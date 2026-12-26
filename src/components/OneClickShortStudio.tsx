'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ImageDown,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
  Wand2,
  Video,
} from 'lucide-react';
import {
  buildSmartFallbackShort,
  generateOneClickShort,
  getRandomPreset,
  ONE_CLICK_PRESETS,
  VIRAL_CATEGORIES,
  type OneClickShortData,
  type ViralCategory,
} from '@/lib/one-click-short';
import {
  CANVAS_H,
  CANVAS_W,
  CAPTION_STYLES,
  createSceneVisualState,
  drawShortFrame,
  drawThumbnailFrame,
  type CaptionStyleId,
  type SceneVisualState,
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

const VOICES = [
  { id: 'christopher', label: 'Christopher (גברי אנרגטי)' },
  { id: 'jenny', label: 'Jenny (נשי טבעי)' },
  { id: 'guy', label: 'Guy (קריינות חדה)' },
  { id: 'aria', label: 'Aria (אקספרסיבי)' },
] as const;

type VoiceId = (typeof VOICES)[number]['id'];

const VIDEO_BITS_PER_SECOND = 8_000_000; // 8 Mbps crisp HD for YouTube Shorts
const AUDIO_BITS_PER_SECOND = 192_000; // 192 kbps clean narration audio

export function OneClickShortStudio() {
  const [selectedCategory, setSelectedCategory] = useState<ViralCategory>(
    ONE_CLICK_PRESETS[0].category
  );
  const [topicInput, setTopicInput] = useState(ONE_CLICK_PRESETS[0].topicEnglish);
  const [voice, setVoice] = useState<VoiceId>('christopher');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleId>('hormozi');
  const [musicMood, setMusicMood] = useState<MusicMoodId>('energy');
  const [narrationSpeed, setNarrationSpeed] = useState<NarrationSpeed>(1.1);
  const [musicVolume, setMusicVolume] = useState<number>(0.45);
  const [voiceVolume, setVoiceVolume] = useState<number>(1.0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [shortData, setShortData] = useState<OneClickShortData>(() =>
    buildSmartFallbackShort(ONE_CLICK_PRESETS[0].topicEnglish, ONE_CLICK_PRESETS[0].category)
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visualStateRef = useRef<SceneVisualState>(createSceneVisualState());
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);

  // Real TTS audio buffer + active Web Audio mixer session ref
  const ttsArrayBufferRef = useRef<ArrayBuffer | null>(null);
  const activeMixRef = useRef<ActiveMixSession | null>(null);

  const effectiveDurationSec = useMemo(
    () => Number((shortData.totalDurationSec / narrationSpeed).toFixed(2)),
    [shortData.totalDurationSec, narrationSpeed]
  );

  const scaledScenes = useMemo(
    () =>
      shortData.scenes.map((s) => ({
        ...s,
        durationSec: s.durationSec / narrationSpeed,
      })),
    [shortData.scenes, narrationSpeed]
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

  // Fetches real MP3 narration from /api/tts
  const fetchTtsBuffer = useCallback(
    async (text: string, voiceId: VoiceId): Promise<ArrayBuffer | null> => {
      try {
        setTtsStatus('מפיק קריינות אנגלית טבעית...');
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voice: voiceId }),
        });
        if (!res.ok) {
          setTtsStatus(null);
          return null;
        }
        const buf = await res.arrayBuffer();
        ttsArrayBufferRef.current = buf;
        setTtsStatus('קריינות אנגלית מוכנה להטמעה');
        return buf;
      } catch {
        setTtsStatus(null);
        return null;
      }
    },
    []
  );

  // Starts live preview mix via studio-audio-mixer (voiceover + auto-ducked music + transition SFX)
  const startMixedAudio = useCallback(
    async (
      _unused: AudioNode | null,
      offsetSec = 0,
      audioBufOverride?: ArrayBuffer | null
    ) => {
      stopAllAudio();
      if (!soundEnabled) return;

      try {
        const rawBuf = audioBufOverride ?? ttsArrayBufferRef.current;
        if (!rawBuf && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(shortData.fullScriptEnglish);
          u.lang = 'en-US';
          u.rate = narrationSpeed;
          window.speechSynthesis.speak(u);
        }

        const session = await startStudioAudioMix({
          recordToStream: false,
          totalDurationSec: effectiveDurationSec,
          scenes: scaledScenes,
          voiceArrayBuffer: rawBuf,
          config: {
            mood: musicMood,
            speed: narrationSpeed,
            musicVolume,
            voiceVolume,
            sfxEnabled,
          },
          offsetSec,
        });
        activeMixRef.current = session;
      } catch {
        // Ignore audio context errors gracefully
      }
    },
    [
      effectiveDurationSec,
      musicMood,
      musicVolume,
      narrationSpeed,
      scaledScenes,
      sfxEnabled,
      shortData.fullScriptEnglish,
      soundEnabled,
      stopAllAudio,
      voiceVolume,
    ]
  );

  // Render current frame whenever shortData, currentTime, captionStyle, or speed changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const modelTime = Math.min(shortData.totalDurationSec, currentTime * narrationSpeed);
    drawShortFrame(ctx, shortData, modelTime, visualStateRef.current, captionStyle);
  }, [shortData, currentTime, captionStyle, narrationSpeed]);

  // Playback animation loop (synced to effectiveDurationSec)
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
      ttsArrayBufferRef.current = null;

      const settings = loadStudioSettings();
      const generated = await generateOneClickShort(
        targetTopic,
        targetCat,
        settings.geminiApiKey
      );
      setShortData(generated);

      const buf = await fetchTtsBuffer(generated.fullScriptEnglish, voice);
      setIsGenerating(false);

      setIsPlaying(true);
      void startMixedAudio(null, 0, buf);
    },
    [
      fetchTtsBuffer,
      selectedCategory,
      startMixedAudio,
      stopAllAudio,
      topicInput,
      voice,
    ]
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
      if (!ttsArrayBufferRef.current) {
        await fetchTtsBuffer(shortData.fullScriptEnglish, voice);
      }
      setIsPlaying(true);
      void startMixedAudio(null, startAt);
    }
  }, [
    currentTime,
    effectiveDurationSec,
    fetchTtsBuffer,
    isPlaying,
    shortData.fullScriptEnglish,
    startMixedAudio,
    stopAllAudio,
    voice,
  ]);

  const handleReplay = useCallback(async () => {
    stopAllAudio();
    setCurrentTime(0);
    if (!ttsArrayBufferRef.current) {
      await fetchTtsBuffer(shortData.fullScriptEnglish, voice);
    }
    setIsPlaying(true);
    void startMixedAudio(null, 0);
  }, [fetchTtsBuffer, shortData.fullScriptEnglish, startMixedAudio, stopAllAudio, voice]);

  const handleDownloadThumbnail = useCallback(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = CANVAS_W;
    offscreen.height = CANVAS_H;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    drawThumbnailFrame(ctx, shortData, visualStateRef.current, captionStyle);

    const slug =
      shortData.topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'viral-short';

    offscreen.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}-thumbnail-1080x1920.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportStatus('תמונת ה-Thumbnail (PNG 1080x1920) הורדה בהצלחה!');
    }, 'image/png');
  }, [captionStyle, shortData]);

  const handleExportVideo = useCallback(async () => {
    if (isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportStatus('הדפדפן אינו תומך בייצוא MediaRecorder. נסו Chrome או Edge.');
      return;
    }

    stopAllAudio();
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress(0);
    setExportStatus('מכין קריינות ואודיו להטמעה באיכות HD...');

    // Ensure real TTS buffer is ready before recording
    let rawBuf = ttsArrayBufferRef.current;
    if (!rawBuf) {
      rawBuf = await fetchTtsBuffer(shortData.fullScriptEnglish, voice);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const videoStream = canvas.captureStream(30);
    let combinedStream: MediaStream = videoStream;
    let mixSession: ActiveMixSession | null = null;

    try {
      mixSession = await startStudioAudioMix({
        recordToStream: true,
        totalDurationSec: effectiveDurationSec,
        scenes: scaledScenes,
        voiceArrayBuffer: rawBuf,
        config: {
          mood: musicMood,
          speed: narrationSpeed,
          musicVolume,
          voiceVolume,
          sfxEnabled,
        },
        offsetSec: 0,
      });

      if (mixSession.mediaStream) {
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...mixSession.mediaStream.getAudioTracks(),
        ]);
      }
    } catch {
      combinedStream = videoStream;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const selectedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const recorderOptions: MediaRecorderOptions = {
      videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
      audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      ...(selectedMime ? { mimeType: selectedMime } : {}),
    };

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, recorderOptions);
    } catch {
      recorder = selectedMime
        ? new MediaRecorder(combinedStream, { mimeType: selectedMime })
        : new MediaRecorder(combinedStream);
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      if (mixSession) {
        mixSession.stop();
        mixSession = null;
      }

      const isMp4 = selectedMime.includes('mp4');
      const ext = isMp4 ? 'mp4' : 'webm';
      const blob = new Blob(chunks, {
        type: selectedMime || 'video/webm',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug =
        shortData.topic
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 32) || 'viral-short';
      a.href = url;
      a.download = `${slug}-1080x1920.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportProgress(100);
      setExportStatus(`הווידאו הורד באיכות 1080x1920 8Mbps (${ext.toUpperCase()})!`);
      setIsExporting(false);
    };

    recorder.start(200);
    const totalMs = effectiveDurationSec * 1000;
    const startMs = performance.now();

    const renderExportFrame = (now: number) => {
      const elapsedMs = now - startMs;
      const elapsedSec = Math.min(effectiveDurationSec, elapsedMs / 1000);
      const modelTime = Math.min(shortData.totalDurationSec, elapsedSec * narrationSpeed);
      drawShortFrame(ctx, shortData, modelTime, visualStateRef.current, captionStyle);
      setCurrentTime(elapsedSec);

      const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
      setExportProgress(pct);
      setExportStatus(`מייצא וידאו 1080x1920 (8Mbps)... ${pct}%`);

      if (elapsedMs < totalMs) {
        requestAnimationFrame(renderExportFrame);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(renderExportFrame);
  }, [
    captionStyle,
    effectiveDurationSec,
    fetchTtsBuffer,
    isExporting,
    musicMood,
    musicVolume,
    narrationSpeed,
    scaledScenes,
    sfxEnabled,
    shortData,
    stopAllAudio,
    voice,
    voiceVolume,
  ]);

  return (
    <section
      aria-label="סטודיו יצירת סרטון בלחיצה אחת"
      className="studio-surface rounded-2xl border border-cyan-400/25 p-5 shadow-2xl shadow-black/40 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2 text-[11px] font-semibold text-cyan-200">
              1080×1920 · 8Mbps HD
            </span>
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-purple-400/30 bg-purple-500/15 px-2 text-[11px] font-medium text-purple-200">
              {shortData.source === 'gemini' ? 'תסריט Gemini AI' : 'מנוע ויראלי מובנה'}
            </span>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              סטודיו יצירת Shorts ויראליים באנגלית בלחיצה אחת
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            ויזואל קולנועי ייחודי לכל קטגוריה, 3 סגנונות כתוביות ויראליות באזור בטוח ל-YouTube Shorts, קריינות אנגלית מוטמעת ו-Thumbnail PNG להורדה.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Controls, Script, Export & YouTube Pack */}
        <div className="space-y-5">
          {/* Categories */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-300">
                קטגוריות ויראליות (15+ נושאים מוכנים):
              </span>
              <button
                type="button"
                id="surprise-me-btn"
                disabled={isGenerating || isExporting}
                onClick={handleSurpriseMe}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>הפתע אותי</span>
              </button>
            </div>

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
                        setTopicInput(firstInCat.topicEnglish);
                        setShortData(buildSmartFallbackShort(firstInCat.topicEnglish, cat));
                        ttsArrayBufferRef.current = null;
                      }
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                        : 'border-white/10 bg-slate-950/60 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topic Input + Voice + Generate */}
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="one-click-topic"
                type="text"
                dir="ltr"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                disabled={isGenerating || isExporting}
                placeholder="e.g. Why water can freeze in mid-air"
                className="flex-1 rounded-xl border border-white/12 bg-slate-950/90 px-4 py-3 text-left text-sm text-white placeholder:text-zinc-500 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
              />
              <button
                type="button"
                id="one-click-generate-btn"
                disabled={isGenerating || isExporting}
                onClick={() => void handleOneClickGenerate()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                <span>צור סרטון בלחיצה אחת</span>
              </button>
            </div>

            {/* Category Presets + Voice Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {categoryPresets.map((preset) => {
                  const active =
                    topicInput.trim().toLowerCase() === preset.topicEnglish.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isGenerating || isExporting}
                      onClick={() => {
                        setTopicInput(preset.topicEnglish);
                        setShortData(
                          buildSmartFallbackShort(preset.topicEnglish, preset.category)
                        );
                        ttsArrayBufferRef.current = null;
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-cyan-400/60 bg-cyan-500/18 text-cyan-100'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.labelHebrew}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Mic className="h-3.5 w-3.5 text-cyan-300" />
                <select
                  value={voice}
                  onChange={(e) => {
                    setVoice(e.target.value as VoiceId);
                    ttsArrayBufferRef.current = null;
                  }}
                  disabled={isGenerating || isExporting}
                  aria-label="בחירת קול קריינות"
                  className="rounded-lg border border-white/12 bg-slate-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-cyan-400/60 focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {ttsStatus && (
              <p className="text-[11px] text-cyan-300">{ttsStatus}</p>
            )}
          </div>

          {/* Caption Style Quick Picker */}
          <div className="rounded-xl border border-white/10 bg-slate-950/65 p-3.5">
            <div className="mb-2 flex items-center gap-2">
              <Type className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-semibold text-zinc-200">
                סגנון כתוביות ויראליות (אזור בטוח ל-YouTube Shorts):
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {CAPTION_STYLES.map((st) => {
                const active = captionStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setCaptionStyle(st.id)}
                    className={`flex flex-col rounded-xl border px-3 py-2 text-right transition-all cursor-pointer ${
                      active
                        ? 'border-amber-300/70 bg-amber-500/15 shadow-sm shadow-amber-500/10'
                        : 'border-white/10 bg-zinc-900/60 hover:border-white/25'
                    }`}
                  >
                    <span
                      dir="ltr"
                      className={`text-right text-xs font-bold ${
                        active ? 'text-amber-200' : 'text-zinc-100'
                      }`}
                    >
                      {st.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-zinc-400">
                      {st.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Audio Mixer Controls */}
          <div className="rounded-xl border border-purple-400/20 bg-slate-950/65 p-3.5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-purple-300" />
                <span className="text-xs font-semibold text-zinc-200">
                  מיקסר אודיו מקצועי (Audio Ducking אוטומטי):
                </span>
              </div>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setSfxEnabled((v) => !v)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  sfxEnabled
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                אפקטי Whoosh &amp; Pop: {sfxEnabled ? 'פעיל' : 'כבוי'}
              </button>
            </div>

            {/* Music Moods */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Music className="h-3 w-3 text-cyan-300" />
                <span>מוזיקת רקע ללא זכויות יוצרים:</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {MUSIC_MOODS.map((m) => {
                  const active = musicMood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={isExporting}
                      onClick={() => setMusicMood(m.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-purple-400/70 bg-purple-500/20 text-purple-100'
                          : 'border-white/10 bg-zinc-900/60 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <span dir="ltr" className="block text-[11px] font-bold">
                        {m.label}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-zinc-400">
                        {m.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Speed & Volume Sliders */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3 sm:items-end">
              {/* Narration Speed */}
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
                        className={`flex-1 rounded-lg border py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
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

              {/* Music Volume */}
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

              {/* Voice Volume */}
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
            </div>
          </div>

          {/* Generated Script & Hook Breakdown */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">
                  תסריט הסרטון ({effectiveDurationSec} שניות ב-{narrationSpeed}x · Loopable)
                </h3>
              </div>
              <CopyButton
                text={shortData.fullScriptEnglish}
                label="העתק תסריט באנגלית"
                size="xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {shortData.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  className="rounded-lg border border-white/8 bg-black/35 p-3"
                >
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span dir="ltr" className="font-semibold text-cyan-300">
                      {scene.label}
                    </span>
                    <span className="font-mono">{scene.durationSec}s</span>
                  </div>
                  <p dir="ltr" className="text-left text-xs leading-relaxed text-zinc-100">
                    {scene.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Export / Download Controls + Thumbnail PNG */}
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-emerald-100">
                  ייצוא HD והורדה ישירה (1080×1920 · 8Mbps)
                </h3>
                <p className="text-xs text-zinc-300">
                  וידאו חד ל-YouTube Shorts עם אודיו 192kbps, קריינות אנגלית מוטמעת ומוזיקת רקע עדינה.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="download-thumbnail-btn"
                  disabled={isExporting}
                  onClick={handleDownloadThumbnail}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2.5 text-xs font-bold text-cyan-100 transition-colors hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
                >
                  <ImageDown className="h-4 w-4" />
                  <span>הורד Thumbnail PNG</span>
                </button>
                <button
                  type="button"
                  id="export-video-btn"
                  disabled={isExporting}
                  onClick={handleExportVideo}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>{isExporting ? 'מייצא HD...' : 'הורד וידאו מוכן'}</span>
                </button>
              </div>
            </div>

            {(isExporting || exportProgress > 0 || exportStatus) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-emerald-200">
                  <span>{exportStatus}</span>
                  <span className="font-mono">{exportProgress}%</span>
                </div>
                {isExporting || exportProgress > 0 ? (
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-400 transition-all duration-150"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Ready for YouTube Shorts Upload Card */}
          <div className="rounded-xl border border-rose-400/25 bg-rose-500/6 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-rose-400" />
              <h3 className="text-sm font-bold text-white">
                מוכן להעלאה ל-YouTube Shorts
              </h3>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] text-zinc-400">כותרת ויראלית (EN)</span>
                  <p dir="ltr" className="truncate text-left text-xs font-semibold text-white">
                    {shortData.youtubeTitle}
                  </p>
                </div>
                <CopyButton text={shortData.youtubeTitle} label="העתק כותרת" size="xs" />
              </div>

              <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] text-zinc-400">תיאור קצר (EN)</span>
                  <p dir="ltr" className="whitespace-pre-wrap text-left text-xs text-zinc-200">
                    {shortData.youtubeDescription}
                  </p>
                </div>
                <CopyButton
                  text={shortData.youtubeDescription}
                  label="העתק תיאור"
                  size="xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/35 px-3 py-2">
                <div dir="ltr" className="min-w-0 flex-1 text-left font-mono text-xs text-cyan-200">
                  {shortData.youtubeHashtags.join(' ')}
                </div>
                <CopyButton
                  text={shortData.youtubeHashtags.join(' ')}
                  label="העתק Hashtags"
                  size="xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 9:16 Vertical Phone Preview */}
        <div className="flex flex-col items-center lg:sticky lg:top-24">
          <div className="relative w-full max-w-[300px] overflow-hidden rounded-[2rem] border-4 border-zinc-800 bg-slate-950 shadow-2xl shadow-cyan-500/10">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="block aspect-[9/16] w-full bg-slate-950"
            />
          </div>

          {/* Player Controls */}
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  <span>השהה</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-300" />
                  <span>נגן תצוגה מקדימה</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleReplay()}
              disabled={isExporting}
              aria-label="נגן מההתחלה"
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
              className="rounded-xl border border-white/15 bg-zinc-900 p-2 text-zinc-200 transition-colors hover:bg-zinc-800 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
