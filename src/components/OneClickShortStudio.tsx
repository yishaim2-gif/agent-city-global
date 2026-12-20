'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  buildSmartFallbackShort,
  ONE_CLICK_PRESETS,
  type OneClickShortData,
  type ShortScene,
} from '@/lib/one-click-short';
import { CopyButton } from './CopyButton';

const CANVAS_W = 720;
const CANVAS_H = 1280;

interface Particle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  alpha: number;
}

function createParticles(count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i += 1) {
    list.push({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      r: 1.5 + Math.random() * 4,
      speedY: -22 - Math.random() * 48,
      speedX: (Math.random() - 0.5) * 18,
      alpha: 0.2 + Math.random() * 0.55,
    });
  }
  return list;
}

function getSceneAtTime(scenes: ShortScene[], timeSec: number): ShortScene {
  let acc = 0;
  for (const scene of scenes) {
    acc += scene.durationSec;
    if (timeSec <= acc) return scene;
  }
  return scenes[scenes.length - 1];
}

function drawShortFrame(
  ctx: CanvasRenderingContext2D,
  short: OneClickShortData,
  timeSec: number,
  particles: Particle[]
) {
  const scene = getSceneAtTime(short.scenes, timeSec);
  const progress = Math.min(1, Math.max(0, timeSec / short.totalDurationSec));

  // 1. Smooth animated vertical 9:16 gradient background
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  grad.addColorStop(0, scene.bgStart);
  grad.addColorStop(0.55, scene.bgEnd);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 2. Pulsing kinetic energy orb behind text
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2);
  const orbRadius = 210 + pulse * 55;
  const orbGrad = ctx.createRadialGradient(
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    20,
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    orbRadius
  );
  orbGrad.addColorStop(0, `${scene.accentHex}44`);
  orbGrad.addColorStop(0.6, `${scene.accentHex}14`);
  orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(CANVAS_W / 2, CANVAS_H * 0.48, orbRadius, 0, Math.PI * 2);
  ctx.fill();

  // 3. Smooth floating particles
  for (const p of particles) {
    const py = ((p.y + timeSec * p.speedY) % CANVAS_H + CANVAS_H) % CANVAS_H;
    const px = ((p.x + timeSec * p.speedX) % CANVAS_W + CANVAS_W) % CANVAS_W;
    ctx.fillStyle = scene.accentHex;
    ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(timeSec * 2 + p.x));
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 4. Top progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(36, 44, CANVAS_W - 72, 8);
  ctx.fillStyle = scene.accentHex;
  ctx.fillRect(36, 44, (CANVAS_W - 72) * progress, 8);

  // 5. Top badge (Hook / Scene indicator)
  ctx.font = '700 22px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(
    scene.sceneNumber === 1
      ? '⚡ HOOK'
      : scene.sceneNumber === short.scenes.length
        ? '💬 YOUR TURN'
        : `PART ${scene.sceneNumber} / ${short.scenes.length}`,
    CANVAS_W / 2,
    104
  );

  // 6. Dynamic word-by-word highlighted subtitles (current scene words)
  const sceneWords = short.words.filter((w) => w.sceneNumber === scene.sceneNumber);
  const maxWidth = CANVAS_W - 108;
  ctx.font = '800 48px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  // Wrap words into lines
  const lines: Array<typeof sceneWords> = [];
  let currentLine: typeof sceneWords = [];
  let currentWidth = 0;
  const spaceW = ctx.measureText(' ').width;

  for (const w of sceneWords) {
    const wWidth = ctx.measureText(w.word).width;
    if (currentLine.length > 0 && currentWidth + spaceW + wWidth > maxWidth) {
      lines.push(currentLine);
      currentLine = [w];
      currentWidth = wWidth;
    } else {
      currentLine.push(w);
      currentWidth += (currentLine.length > 1 ? spaceW : 0) + wWidth;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const lineHeight = 68;
  const blockHeight = lines.length * lineHeight;
  const startY = CANVAS_H * 0.5 - blockHeight / 2 + lineHeight / 2;

  lines.forEach((line, lineIdx) => {
    const lineText = line.map((w) => w.word).join(' ');
    const totalLineWidth = ctx.measureText(lineText).width;
    let cursorX = CANVAS_W / 2 - totalLineWidth / 2;
    const y = startY + lineIdx * lineHeight;

    for (const w of line) {
      const wWidth = ctx.measureText(w.word).width;
      const isActive = timeSec >= w.startSec && timeSec <= w.endSec;
      const isSpoken = timeSec > w.endSec;

      if (isActive) {
        // Highlight pill behind active word
        ctx.fillStyle = scene.accentHex;
        const padX = 12;
        const padY = 28;
        ctx.beginPath();
        ctx.roundRect(cursorX - padX, y - padY, wWidth + padX * 2, padY * 2, 14);
        ctx.fill();

        ctx.fillStyle = '#020617';
        ctx.textAlign = 'left';
        ctx.fillText(w.word, cursorX, y);
      } else {
        ctx.fillStyle = isSpoken
          ? '#ffffff'
          : w.isPowerWord
            ? '#fde047'
            : 'rgba(255,255,255,0.48)';
        ctx.textAlign = 'left';
        ctx.fillText(w.word, cursorX, y);
      }

      cursorX += wWidth + spaceW;
    }
  });

  // 7. Bottom watermark / CTA bar
  ctx.textAlign = 'center';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('9:16 VIRAL SHORT · AGENT CITY GLOBAL', CANVAS_W / 2, CANVAS_H - 64);
}

export function OneClickShortStudio() {
  const [topicInput, setTopicInput] = useState(ONE_CLICK_PRESETS[0].topicEnglish);
  const [shortData, setShortData] = useState<OneClickShortData>(() =>
    buildSmartFallbackShort(ONE_CLICK_PRESETS[0].topicEnglish)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>(createParticles(28));
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakEnglish = useCallback(
    (text: string) => {
      if (!soundEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 1.06;
      utterance.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const enVoice =
        voices.find((v) => v.lang.startsWith('en-US')) ??
        voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utterance.voice = enVoice;
      window.speechSynthesis.speak(utterance);
    },
    [soundEnabled]
  );

  // Render current frame whenever shortData or currentTime changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawShortFrame(ctx, shortData, currentTime, particlesRef.current);
  }, [shortData, currentTime]);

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
        stopSpeech();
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
      stopSpeech();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [stopSpeech]);

  const handleOneClickGenerate = useCallback(() => {
    const clean = topicInput.trim() || ONE_CLICK_PRESETS[0].topicEnglish;
    setIsGenerating(true);
    stopSpeech();
    setIsPlaying(false);
    setCurrentTime(0);
    setExportStatus(null);

    // Instant smart generation (works 100% offline/without API keys)
    const generated = buildSmartFallbackShort(clean);
    setShortData(generated);
    setIsGenerating(false);

    // Auto-start preview with English narration
    setIsPlaying(true);
    speakEnglish(generated.fullScriptEnglish);
  }, [speakEnglish, stopSpeech, topicInput]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      if (currentTime >= shortData.totalDurationSec - 0.1) {
        setCurrentTime(0);
      }
      setIsPlaying(true);
      if (currentTime < 0.5) {
        speakEnglish(shortData.fullScriptEnglish);
      }
    }
  }, [currentTime, isPlaying, shortData.fullScriptEnglish, shortData.totalDurationSec, speakEnglish, stopSpeech]);

  const handleReplay = useCallback(() => {
    stopSpeech();
    setCurrentTime(0);
    setIsPlaying(true);
    speakEnglish(shortData.fullScriptEnglish);
  }, [shortData.fullScriptEnglish, speakEnglish, stopSpeech]);

  const handleExportVideo = useCallback(async () => {
    if (isExporting) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportStatus('הדפדפן אינו תומך בייצוא MediaRecorder. נסו Chrome או Edge.');
      return;
    }

    stopSpeech();
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress(0);
    setExportStatus('מכין קובץ וידאו 9:16...');

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const videoStream = canvas.captureStream(30);
    let combinedStream: MediaStream = videoStream;
    let audioCtx: AudioContext | null = null;
    let beatTimer: number | null = null;

    // Synthesize a clean rhythmic ambient pulse track so exported video has audio
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.08;
      gain.connect(dest);

      const playPulse = (freq: number) => {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        env.gain.setValueAtTime(0.12, audioCtx.currentTime);
        env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        osc.connect(env);
        env.connect(gain);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.36);
      };

      playPulse(110);
      beatTimer = window.setInterval(() => playPulse(146.83), 500);
      combinedStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);
    } catch {
      // Fallback to video-only stream if AudioContext is blocked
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

    const recorder = selectedMime
      ? new MediaRecorder(combinedStream, { mimeType: selectedMime })
      : new MediaRecorder(combinedStream);

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      if (beatTimer) window.clearInterval(beatTimer);
      if (audioCtx) void audioCtx.close().catch(() => {});

      const isMp4 = selectedMime.includes('mp4');
      const ext = isMp4 ? 'mp4' : 'webm';
      const blob = new Blob(chunks, {
        type: selectedMime || 'video/webm',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = shortData.topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'viral-short';
      a.href = url;
      a.download = `${slug}-9x16.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportProgress(100);
      setExportStatus(`הווידאו הורד בהצלחה (${ext.toUpperCase()})!`);
      setIsExporting(false);
    };

    recorder.start(200);
    const totalMs = shortData.totalDurationSec * 1000;
    const startMs = performance.now();

    const renderExportFrame = (now: number) => {
      const elapsedMs = now - startMs;
      const tSec = Math.min(shortData.totalDurationSec, elapsedMs / 1000);
      drawShortFrame(ctx, shortData, tSec, particlesRef.current);
      setCurrentTime(tSec);

      const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
      setExportProgress(pct);
      setExportStatus(`מייצא וידאו 9:16... ${pct}%`);

      if (elapsedMs < totalMs) {
        requestAnimationFrame(renderExportFrame);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(renderExportFrame);
  }, [isExporting, shortData, stopSpeech]);

  return (
    <section
      aria-label="סטודיו יצירת סרטון בלחיצה אחת"
      className="studio-surface rounded-2xl border border-cyan-400/25 p-5 shadow-2xl shadow-black/40 sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2 text-[11px] font-semibold text-cyan-200">
              קליק אחד · מוכן להורדה
            </span>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              סטודיו יצירת Shorts ויראליים באנגלית בלחיצה אחת
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            בחרו רעיון מוכן או הקלידו נושא קצר באנגלית — המערכת מפיקה תסריט ממכר, קריינות, כתוביות דינמיות מילה-אחר-מילה ווידאו 9:16 מוכן להורדה (עובד מיידית גם בלי מפתח API).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Left/Right (RTL start): Controls & Script */}
        <div className="space-y-5">
          <div>
            <label
              htmlFor="one-click-topic"
              className="mb-2 block text-sm font-semibold text-zinc-100"
            >
              נושא הסרטון באנגלית (או בחרו מהרעיונות המוכנים)
            </label>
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
                onClick={handleOneClickGenerate}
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

            {/* Ready-made presets */}
            <div className="mt-3 flex flex-wrap gap-2">
              {ONE_CLICK_PRESETS.map((preset) => {
                const active =
                  topicInput.trim().toLowerCase() === preset.topicEnglish.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isGenerating || isExporting}
                    onClick={() => setTopicInput(preset.topicEnglish)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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
          </div>

          {/* Generated Script & Hook Breakdown */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">
                  תסריט הסרטון ({shortData.totalDurationSec} שניות)
                </h3>
              </div>
              <CopyButton
                text={shortData.fullScriptEnglish}
                label="העתק תסריט באנגלית"
                size="xs"
              />
            </div>

            <div className="space-y-2">
              {shortData.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  className="rounded-lg border border-white/8 bg-black/35 p-3"
                >
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="font-semibold text-cyan-300">
                      סצנה {scene.sceneNumber}
                      {scene.sceneNumber === 1 ? ' (Hook 2 שנ׳)' : ''}
                    </span>
                    <span className="font-mono">{scene.durationSec}s</span>
                  </div>
                  <p dir="ltr" className="text-left text-xs leading-relaxed text-zinc-100 sm:text-sm">
                    {scene.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Export / Download Controls */}
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-emerald-100">
                  ייצוא והורדה ישירה (9:16)
                </h3>
                <p className="text-xs text-zinc-300">
                  מייצר קובץ וידאו מוכן להעלאה ל-YouTube Shorts / Reels / TikTok ישירות בדפדפן.
                </p>
              </div>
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
                <span>{isExporting ? 'מייצא וידאו...' : 'הורד וידאו מוכן'}</span>
              </button>
            </div>

            {(isExporting || exportProgress > 0) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-emerald-200">
                  <span>{exportStatus}</span>
                  <span className="font-mono">{exportProgress}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-400 transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 9:16 Vertical Phone Preview */}
        <div className="flex flex-col items-center">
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
              onClick={handleTogglePlay}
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
              onClick={handleReplay}
              disabled={isExporting}
              aria-label="נגן מההתחלה"
              className="rounded-xl border border-white/15 bg-zinc-900 p-2 text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (soundEnabled) stopSpeech();
                setSoundEnabled((v) => !v);
              }}
              aria-label={soundEnabled ? 'השתק קריינות' : 'הפעל קריינות'}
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
