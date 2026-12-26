'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ImageDown,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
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

  // Real TTS audio buffer + WebAudio playback refs
  const ttsArrayBufferRef = useRef<ArrayBuffer | null>(null);
  const activeAudioCtxRef = useRef<AudioContext | null>(null);
  const activeBeatTimerRef = useRef<number | null>(null);

  const categoryPresets = useMemo(
    () => ONE_CLICK_PRESETS.filter((p) => p.category === selectedCategory),
    [selectedCategory]
  );

  const stopAllAudio = useCallback(() => {
    if (activeBeatTimerRef.current) {
      window.clearInterval(activeBeatTimerRef.current);
      activeBeatTimerRef.current = null;
    }
    if (activeAudioCtxRef.current) {
      void activeAudioCtxRef.current.close().catch(() => {});
      activeAudioCtxRef.current = null;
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

  // Starts mixed AudioContext (real voiceover + ducked rhythmic beat)
  const startMixedAudio = useCallback(
    async (
      destinationNode: AudioNode | null,
      offsetSec = 0,
      audioBufOverride?: ArrayBuffer | null
    ) => {
      stopAllAudio();
      if (!soundEnabled && !destinationNode) return;

      try {
        const audioCtx = new AudioContext();
        activeAudioCtxRef.current = audioCtx;
        const target = destinationNode ?? audioCtx.destination;

        // 1. Ducked rhythmic background music (kept subtle at 0.055 so voice is crystal clear)
        const musicGain = audioCtx.createGain();
        musicGain.gain.value = 0.055;
        musicGain.connect(target);

        const playBeat = (freq: number) => {
          if (!activeAudioCtxRef.current || activeAudioCtxRef.current.state === 'closed') {
            return;
          }
          const osc = audioCtx.createOscillator();
          const env = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          env.gain.setValueAtTime(0.14, audioCtx.currentTime);
          env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.32);
          osc.connect(env);
          env.connect(musicGain);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.34);
        };

        playBeat(110);
        let beatStep = 0;
        activeBeatTimerRef.current = window.setInterval(() => {
          beatStep += 1;
          playBeat(beatStep % 2 === 0 ? 110 : 146.83);
        }, 480);

        // 2. Real English voiceover from /api/tts
        const rawBuf = audioBufOverride ?? ttsArrayBufferRef.current;
        if (rawBuf && rawBuf.byteLength > 0) {
          const decoded = await audioCtx.decodeAudioData(rawBuf.slice(0));
          const voiceSource = audioCtx.createBufferSource();
          voiceSource.buffer = decoded;
          const voiceGain = audioCtx.createGain();
          voiceGain.gain.value = 1.0;
          voiceSource.connect(voiceGain);
          voiceGain.connect(target);
          voiceSource.start(0, Math.max(0, offsetSec));
        } else if (!destinationNode && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(shortData.fullScriptEnglish);
          u.lang = 'en-US';
          u.rate = 1.06;
          window.speechSynthesis.speak(u);
        }
      } catch {
        // Ignore audio context errors gracefully
      }
    },
    [shortData.fullScriptEnglish, soundEnabled, stopAllAudio]
  );

  // Render current frame whenever shortData, currentTime, or captionStyle changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawShortFrame(ctx, shortData, currentTime, visualStateRef.current, captionStyle);
  }, [shortData, currentTime, captionStyle]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    playStartRef.current = performance.now() - currentTime * 1000;

    const tick = (now: number) => {
      const elapsed = (now - playStartRef.current) / 1000;
      if (elapsed >= shortData.totalDurationSec) {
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
  }, [isPlaying, shortData.totalDurationSec]);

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
      const startAt = currentTime >= shortData.totalDurationSec - 0.1 ? 0 : currentTime;
      if (startAt === 0) setCurrentTime(0);
      if (!ttsArrayBufferRef.current) {
        await fetchTtsBuffer(shortData.fullScriptEnglish, voice);
      }
      setIsPlaying(true);
      void startMixedAudio(null, startAt);
    }
  }, [
    currentTime,
    fetchTtsBuffer,
    isPlaying,
    shortData.fullScriptEnglish,
    shortData.totalDurationSec,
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
    let exportAudioCtx: AudioContext | null = null;
    let beatTimer: number | null = null;

    try {
      exportAudioCtx = new AudioContext();
      const dest = exportAudioCtx.createMediaStreamDestination();

      // Ducked background beat
      const musicGain = exportAudioCtx.createGain();
      musicGain.gain.value = 0.055;
      musicGain.connect(dest);

      const playBeat = (freq: number) => {
        if (!exportAudioCtx || exportAudioCtx.state === 'closed') return;
        const osc = exportAudioCtx.createOscillator();
        const env = exportAudioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, exportAudioCtx.currentTime);
        env.gain.setValueAtTime(0.14, exportAudioCtx.currentTime);
        env.gain.exponentialRampToValueAtTime(0.001, exportAudioCtx.currentTime + 0.32);
        osc.connect(env);
        env.connect(musicGain);
        osc.start();
        osc.stop(exportAudioCtx.currentTime + 0.34);
      };

      playBeat(110);
      let step = 0;
      beatTimer = window.setInterval(() => {
        step += 1;
        playBeat(step % 2 === 0 ? 110 : 146.83);
      }, 480);

      // Real English voiceover embedded into the recording stream
      if (rawBuf && rawBuf.byteLength > 0) {
        const decoded = await exportAudioCtx.decodeAudioData(rawBuf.slice(0));
        const voiceSource = exportAudioCtx.createBufferSource();
        voiceSource.buffer = decoded;
        const voiceGain = exportAudioCtx.createGain();
        voiceGain.gain.value = 1.0;
        voiceSource.connect(voiceGain);
        voiceGain.connect(dest);
        voiceSource.start(0);
      }

      combinedStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);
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
      if (beatTimer) window.clearInterval(beatTimer);
      if (exportAudioCtx) void exportAudioCtx.close().catch(() => {});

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
    const totalMs = shortData.totalDurationSec * 1000;
    const startMs = performance.now();

    const renderExportFrame = (now: number) => {
      const elapsedMs = now - startMs;
      const tSec = Math.min(shortData.totalDurationSec, elapsedMs / 1000);
      drawShortFrame(ctx, shortData, tSec, visualStateRef.current, captionStyle);
      setCurrentTime(tSec);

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
  }, [captionStyle, fetchTtsBuffer, isExporting, shortData, stopAllAudio, voice]);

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

          {/* Generated Script & Hook Breakdown */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">
                  תסריט הסרטון ({shortData.totalDurationSec} שניות · Loopable)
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
