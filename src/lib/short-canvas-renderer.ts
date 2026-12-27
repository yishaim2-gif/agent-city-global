import type {
  OneClickShortData,
  SceneIconType,
  ShortScene,
  ViralCategory,
} from '@/lib/one-click-short';

export const CANVAS_W = 1080;
export const CANVAS_H = 1920;

export type CaptionStyleId = 'hormozi' | 'capcut' | 'neon' | 'minimal';

export interface CaptionStyleOption {
  id: CaptionStyleId;
  label: string;
  description: string;
}

export const CAPTION_STYLES: CaptionStyleOption[] = [
  {
    id: 'hormozi',
    label: 'Hormozi Bold',
    description: 'צהוב-לבן בולט עם קפיצת Pop',
  },
  {
    id: 'capcut',
    label: 'CapCut Punch',
    description: 'רקע צבעוני דינמי למילה הפעילה (CapCut Pro)',
  },
  {
    id: 'neon',
    label: 'Neon Glow',
    description: 'זוהר ניאון חד סביב המילה הפעילה',
  },
  {
    id: 'minimal',
    label: 'Minimal Glass',
    description: 'כרטיס זכוכית כהה ונקי',
  },
];

export interface RenderParticle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  alpha: number;
  layer: number;
}

export interface NeuralNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  length: number;
  seed: number;
}

export interface SceneVisualState {
  particles: RenderParticle[];
  nodes: NeuralNode[];
  matrix: MatrixColumn[];
}

export function createSceneVisualState(): SceneVisualState {
  const particles: RenderParticle[] = [];
  for (let i = 0; i < 95; i += 1) {
    const layer = i % 3;
    particles.push({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      r: layer === 0 ? 1.2 + Math.random() * 1.8 : layer === 1 ? 2.2 + Math.random() * 2.8 : 3.5 + Math.random() * 3.5,
      speedY: layer === 0 ? -12 - Math.random() * 18 : layer === 1 ? -28 - Math.random() * 32 : -48 - Math.random() * 44,
      speedX: (Math.random() - 0.5) * (10 + layer * 10),
      alpha: 0.25 + Math.random() * 0.65,
      layer,
    });
  }

  const nodes: NeuralNode[] = [];
  for (let i = 0; i < 24; i += 1) {
    nodes.push({
      x: Math.random() * CANVAS_W,
      y: 120 + Math.random() * (CANVAS_H - 240),
      vx: (Math.random() - 0.5) * 34,
      vy: (Math.random() - 0.5) * 28,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const matrix: MatrixColumn[] = [];
  const colCount = 26;
  const colStep = CANVAS_W / colCount;
  for (let i = 0; i < colCount; i += 1) {
    matrix.push({
      x: i * colStep + colStep / 2,
      y: Math.random() * CANVAS_H,
      speed: 140 + Math.random() * 240,
      length: 140 + Math.random() * 260,
      seed: i * 17 + 3,
    });
  }

  return { particles, nodes, matrix };
}

export function getSceneTiming(
  scenes: ShortScene[],
  timeSec: number
): { scene: ShortScene; sceneTime: number; sceneStart: number } {
  let acc = 0;
  for (const scene of scenes) {
    if (timeSec <= acc + scene.durationSec) {
      return { scene, sceneTime: Math.max(0, timeSec - acc), sceneStart: acc };
    }
    acc += scene.durationSec;
  }
  const last = scenes[scenes.length - 1];
  const lastStart = Math.max(0, acc - last.durationSec);
  return { scene: last, sceneTime: Math.max(0, timeSec - lastStart), sceneStart: lastStart };
}

function drawCategoryBackground(
  ctx: CanvasRenderingContext2D,
  category: ViralCategory,
  scene: ShortScene,
  timeSec: number,
  state: SceneVisualState
) {
  // Base dramatic gradient per scene
  const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  grad.addColorStop(0, scene.bgStart);
  grad.addColorStop(0.5, scene.bgEnd);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  if (category === 'Space Mysteries') {
    // Rotating nebula / galaxy arms
    ctx.save();
    ctx.translate(CANVAS_W * 0.5, CANVAS_H * 0.34);
    ctx.rotate(timeSec * 0.08);
    const nebula = ctx.createRadialGradient(0, 0, 20, 0, 0, 520);
    nebula.addColorStop(0, `${scene.accentHex}55`);
    nebula.addColorStop(0.45, '#6366f130');
    nebula.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebula;
    ctx.beginPath();
    ctx.ellipse(0, 0, 520, 210, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Spiral rings
    ctx.strokeStyle = `${scene.accentHex}28`;
    ctx.lineWidth = 2.5;
    for (let r = 160; r <= 440; r += 90) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.32, 0.28 * (r / 160), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Twinkling parallax stars
    for (const p of state.particles) {
      const py = (((p.y + timeSec * p.speedY * 0.65) % CANVAS_H) + CANVAS_H) % CANVAS_H;
      const px = (((p.x + timeSec * p.speedX * 0.4) % CANVAS_W) + CANVAS_W) % CANVAS_W;
      const twinkle = 0.5 + 0.5 * Math.sin(timeSec * (2 + p.layer) + p.x);
      ctx.fillStyle = p.layer === 2 ? '#ffffff' : scene.accentHex;
      ctx.globalAlpha = p.alpha * (0.45 + 0.55 * twinkle);
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (category === 'Psychology Facts') {
    // Flowing brainwave sine ribbons
    ctx.save();
    for (let w = 0; w < 4; w += 1) {
      ctx.beginPath();
      const baseY = CANVAS_H * (0.28 + w * 0.16);
      const amp = 34 + w * 10;
      const freq = 0.006 + w * 0.0012;
      for (let x = 0; x <= CANVAS_W; x += 24) {
        const y = baseY + Math.sin(x * freq + timeSec * (1.2 + w * 0.35) + w) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `${scene.accentHex}${w % 2 === 0 ? '38' : '22'}`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();

    // Neural network nodes + animated connections
    const positions = state.nodes.map((n) => ({
      x: (((n.x + timeSec * n.vx) % CANVAS_W) + CANVAS_W) % CANVAS_W,
      y: (((n.y + timeSec * n.vy) % (CANVAS_H - 160)) + (CANVAS_H - 160)) % (CANVAS_H - 160) + 80,
      phase: n.phase,
    }));

    ctx.lineWidth = 1.6;
    for (let i = 0; i < positions.length; i += 1) {
      for (let j = i + 1; j < positions.length; j += 1) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260) {
          const alpha = (1 - dist / 260) * 0.32;
          ctx.strokeStyle = scene.accentHex;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(positions[i].x, positions[i].y);
          ctx.lineTo(positions[j].x, positions[j].y);
          ctx.stroke();
        }
      }
    }

    for (const pos of positions) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3 + pos.phase);
      ctx.globalAlpha = 0.45 + 0.45 * pulse;
      ctx.fillStyle = pulse > 0.7 ? '#f5d0fe' : scene.accentHex;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 4 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (category === 'AI and Tech') {
    // Neon cyber grid floor
    ctx.save();
    ctx.strokeStyle = `${scene.accentHex}22`;
    ctx.lineWidth = 1.5;
    const horizonY = CANVAS_H * 0.62;
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2 + i * 50, horizonY);
      ctx.lineTo(CANVAS_W / 2 + i * 240, CANVAS_H);
      ctx.stroke();
    }
    const gridOffset = (timeSec * 90) % 60;
    for (let y = horizonY + gridOffset; y < CANVAS_H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
    ctx.restore();

    // Falling digital matrix streams
    ctx.font = '700 22px monospace';
    ctx.textAlign = 'center';
    for (const col of state.matrix) {
      const headY = (col.y + timeSec * col.speed) % (CANVAS_H + col.length);
      const trailGrad = ctx.createLinearGradient(col.x, headY - col.length, col.x, headY);
      trailGrad.addColorStop(0, 'rgba(0,0,0,0)');
      trailGrad.addColorStop(0.75, `${scene.accentHex}38`);
      trailGrad.addColorStop(1, `${scene.accentHex}99`);
      ctx.fillStyle = trailGrad;
      ctx.fillRect(col.x - 1.5, headY - col.length, 3, col.length);

      const glyph = ((col.seed + Math.floor(timeSec * 8)) % 2 === 0 ? '1' : '0');
      ctx.fillStyle = '#ccfbf1';
      ctx.globalAlpha = 0.65;
      ctx.fillText(glyph, col.x, headY + 14);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (category === 'History Secrets') {
    // Dramatic golden light shafts & classical arch frame
    ctx.save();
    const beamGrad = ctx.createLinearGradient(CANVAS_W * 0.2, 0, CANVAS_W * 0.75, CANVAS_H);
    beamGrad.addColorStop(0, `${scene.accentHex}32`);
    beamGrad.addColorStop(0.5, `${scene.accentHex}10`);
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(120, 0);
    ctx.lineTo(520, 0);
    ctx.lineTo(940, CANVAS_H);
    ctx.lineTo(360, CANVAS_H);
    ctx.closePath();
    ctx.fill();

    // Subtle stone arch silhouette
    ctx.strokeStyle = `${scene.accentHex}2a`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2, CANVAS_H * 0.36, 360, Math.PI, 0);
    ctx.lineTo(CANVAS_W / 2 + 360, CANVAS_H * 0.88);
    ctx.moveTo(CANVAS_W / 2 - 360, CANVAS_H * 0.36);
    ctx.lineTo(CANVAS_W / 2 - 360, CANVAS_H * 0.88);
    ctx.stroke();

    // Subtle parchment/film horizontal scan lines
    ctx.fillStyle = 'rgba(255,235,190,0.028)';
    for (let y = 0; y < CANVAS_H; y += 16) {
      ctx.fillRect(0, y, CANVAS_W, 2);
    }
    ctx.restore();

    // Warm drifting golden dust motes
    for (const p of state.particles) {
      if (p.layer === 0) continue;
      const py = (((p.y + timeSec * p.speedY * 0.45) % CANVAS_H) + CANVAS_H) % CANVAS_H;
      const px = (((p.x + Math.sin(timeSec + p.y) * 24) % CANVAS_W) + CANVAS_W) % CANVAS_W;
      ctx.fillStyle = '#fde68a';
      ctx.globalAlpha = p.alpha * 0.55;
      ctx.beginPath();
      ctx.arc(px, py, p.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }

  // Mind-Blowing Science: smooth zoom pulse rings + glowing particles
  const zoomPulse = 1 + 0.08 * Math.sin(timeSec * 2.2);
  ctx.save();
  ctx.translate(CANVAS_W / 2, CANVAS_H * 0.34);
  ctx.scale(zoomPulse, zoomPulse);
  const core = ctx.createRadialGradient(0, 0, 20, 0, 0, 440);
  core.addColorStop(0, `${scene.accentHex}45`);
  core.addColorStop(0.55, `${scene.accentHex}12`);
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 440, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.rotate(timeSec * (0.4 + i * 0.15) + (i * Math.PI) / 3);
    ctx.strokeStyle = `${scene.accentHex}44`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 300, 108, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting electron
    const ex = Math.cos(timeSec * (1.8 + i * 0.4)) * 300;
    const ey = Math.sin(timeSec * (1.8 + i * 0.4)) * 108;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  for (const p of state.particles) {
    const py = (((p.y + timeSec * p.speedY) % CANVAS_H) + CANVAS_H) % CANVAS_H;
    const px = (((p.x + timeSec * p.speedX) % CANVAS_W) + CANVAS_W) % CANVAS_W;
    ctx.fillStyle = scene.accentHex;
    ctx.globalAlpha = p.alpha * 0.7;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCentralVectorIcon(
  ctx: CanvasRenderingContext2D,
  sceneNumber: number,
  accentHex: string,
  timeSec: number,
  iconType?: SceneIconType
) {
  const cx = CANVAS_W / 2;
  const cy = CANVAS_H * 0.34;
  const bob = Math.sin(timeSec * 3) * 10;
  const scale = 1 + 0.04 * Math.sin(timeSec * 4);

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);

  // Outer glowing halo circle
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 130);
  halo.addColorStop(0, `${accentHex}55`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, Math.PI * 2);
  ctx.fill();

  // Frosted ring frame
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const variantMap: Record<SceneIconType, number> = {
    lightning: 1,
    radar: 2,
    prism: 3,
    loop: 4,
  };
  const variant = iconType ? variantMap[iconType] : ((sceneNumber - 1) % 4) + 1;
  if (variant === 1) {
    // Lightning bolt (Hook)
    ctx.beginPath();
    ctx.moveTo(8, -42);
    ctx.lineTo(-22, 4);
    ctx.lineTo(2, 4);
    ctx.lineTo(-8, 42);
    ctx.lineTo(26, -6);
    ctx.lineTo(2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (variant === 2) {
    // Rotating radar / eye (Pattern Interrupt)
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(timeSec * 1.4);
    ctx.strokeStyle = `${accentHex}99`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 0.7);
    ctx.stroke();
  } else if (variant === 3) {
    // Diamond prism / breakthrough (Twist)
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(36, 0);
    ctx.lineTo(0, 40);
    ctx.lineTo(-36, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Seamless Loop symbol (CTA / Loop)
    ctx.beginPath();
    ctx.arc(-18, 0, 20, Math.PI * 0.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 0, 20, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();
    // Arrow head hint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(18, -20, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCinematicVignette(ctx: CanvasRenderingContext2D) {
  const vig = ctx.createRadialGradient(
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    CANVAS_W * 0.28,
    CANVAS_W / 2,
    CANVAS_H * 0.48,
    CANVAS_H * 0.65
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.7, 'rgba(2,6,23,0.38)');
  vig.addColorStop(1, 'rgba(0,0,0,0.82)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

const cachedFontStacks: Partial<Record<'montserrat' | 'anton', string>> = {};

function resolveCanvasFontFamily(kind: 'montserrat' | 'anton'): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return kind === 'anton'
      ? 'Anton, Impact, system-ui, sans-serif'
      : 'Montserrat, Inter, system-ui, sans-serif';
  }
  const existing = cachedFontStacks[kind];
  if (existing) return existing;

  const varName = kind === 'anton' ? '--font-anton' : '--font-montserrat';
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  const stack = raw
    ? `${raw}, ${kind === 'anton' ? 'Anton, Impact' : 'Montserrat, Inter'}, system-ui, sans-serif`
    : kind === 'anton'
      ? 'Anton, Impact, system-ui, sans-serif'
      : 'Montserrat, Inter, system-ui, sans-serif';
  if (raw) cachedFontStacks[kind] = stack;
  return stack;
}

function setCanvasLetterSpacing(ctx: CanvasRenderingContext2D, value: string): void {
  const extended = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in extended) {
    try {
      extended.letterSpacing = value;
    } catch {
      // Ignore unsupported letterSpacing values
    }
  }
}

function estimateWordSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean || clean.length <= 3) return 1;
  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function getWordSpeechWeight(rawWord: string): number {
  const clean = rawWord.replace(/[^a-zA-Z0-9%]/g, '');
  const syllables = estimateWordSyllables(clean);
  const lengthBonus = Math.min(2.2, clean.length * 0.14);
  let weight = 0.65 + syllables * 0.55 + lengthBonus;
  if (/(\.\.\.|…|[.?!]["'”’)]*)$/.test(rawWord)) {
    weight += 1.6; // Longer natural pause at sentence end
  } else if (/[,;:—–]["'”’)]*$/.test(rawWord)) {
    weight += 0.85; // Subtle pause after comma / dash
  }
  return Math.max(0.5, weight);
}

function isSentenceEndWord(rawWord: string): boolean {
  return /(\.\.\.|…|[.?!]["'”’)]*)$/.test(rawWord.trim());
}

function splitWordsIntoNaturalChunks<T extends { word: string }>(words: T[]): T[][] {
  // First group into complete sentences so a chunk never mixes sentence end with next sentence start
  const sentences: T[][] = [];
  let curSentence: T[] = [];
  for (const w of words) {
    curSentence.push(w);
    if (isSentenceEndWord(w.word)) {
      sentences.push(curSentence);
      curSentence = [];
    }
  }
  if (curSentence.length > 0) {
    sentences.push(curSentence);
  }

  const MAX_CHUNK = 4;
  const chunks: T[][] = [];

  for (const sentence of sentences) {
    const sChunks: T[][] = [];
    for (let i = 0; i < sentence.length; i += MAX_CHUNK) {
      sChunks.push(sentence.slice(i, i + MAX_CHUNK));
    }
    // Prevent single orphan word in the last chunk of a sentence ([4, 1] -> [3, 2])
    if (sChunks.length >= 2) {
      const last = sChunks[sChunks.length - 1];
      const prev = sChunks[sChunks.length - 2];
      if (last.length === 1 && prev.length >= 3) {
        const moved = prev.pop();
        if (moved) last.unshift(moved);
      }
    }
    chunks.push(...sChunks);
  }

  return chunks;
}

function normalizeCaptionSpacing(text: string): string {
  return text
    // Ensure a space after ., ,, ?, !, ;, : when directly followed by a letter (preserves decimals like 3.14)
    .replace(/([.,?!;:])([A-Za-z])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function expandGluedCaptionTokens<T extends { word: string; startSec: number; endSec: number; isPowerWord?: boolean }>(
  words: T[]
): T[] {
  const expanded: T[] = [];
  for (const w of words) {
    const normalized = normalizeCaptionSpacing(w.word);
    if (!normalized) continue;
    const parts = normalized.split(' ').filter(Boolean);
    if (parts.length <= 1) {
      expanded.push({ ...w, word: parts[0] ?? normalized });
    } else {
      const span = Math.max(0.05, w.endSec - w.startSec);
      const partDur = span / parts.length;
      parts.forEach((part, idx) => {
        expanded.push({
          ...w,
          word: part,
          startSec: w.startSec + idx * partDur,
          endSec: w.startSec + (idx + 1) * partDur,
        });
      });
    }
  }
  return expanded;
}

function resolveCaptionAnchorY(
  style: CaptionStyleId,
  yPos: CaptionYPosId = 'lower_mid',
  blockHeight = 140,
  showWaveform = true
): number {
  const baseRatio =
    yPos === 'center'
      ? 0.5
      : yPos === 'low_safe'
        ? 0.71
        : style === 'capcut'
          ? 0.65
          : 0.62;
  const desiredY = CANVAS_H * baseRatio;
  // Prevent overlapping the waveform (centered at 0.80 * CANVAS_H) or Shorts bottom UI
  const maxBottomY = showWaveform ? CANVAS_H * 0.755 - 16 : CANVAS_H * 0.785;
  const maxAnchorY = maxBottomY - blockHeight / 2;
  const minAnchorY = CANVAS_H * 0.34 + blockHeight / 2;
  return Math.max(minAnchorY, Math.min(maxAnchorY, desiredY));
}

function drawCaptions(
  ctx: CanvasRenderingContext2D,
  short: OneClickShortData,
  scene: ShortScene,
  timeSec: number,
  style: CaptionStyleId,
  captionSize: CaptionSizeId = 'standard',
  captionYPos: CaptionYPosId = 'lower_mid',
  showWaveform = true
) {
  const rawSceneWords = expandGluedCaptionTokens(
    short.words.filter((w) => w.sceneNumber === scene.sceneNumber)
  );
  if (rawSceneWords.length === 0) return;

  // Enforce strict LTR so English trailing punctuation (., ?, !, ...) never flips left
  ctx.direction = 'ltr';

  // Compute realistic syllable + punctuation-pause timing dynamically (also upgrades old drafts)
  const sceneStart = rawSceneWords[0].startSec;
  const sceneEnd = Math.max(sceneStart + 0.1, rawSceneWords[rawSceneWords.length - 1].endSec);
  const sceneSpan = sceneEnd - sceneStart;
  const weights = rawSceneWords.map((w) => getWordSpeechWeight(w.word));
  const totalWeight = weights.reduce((acc, v) => acc + v, 0) || 1;
  let wCursor = sceneStart;
  const allSceneWords = rawSceneWords.map((w, idx) => {
    const dur = (weights[idx] / totalWeight) * sceneSpan;
    const mapped = { ...w, startSec: wCursor, endSec: wCursor + dur };
    wCursor += dur;
    return mapped;
  });

  // Split into natural sentence-bounded 3-4 word chunks without orphan words
  const chunks = splitWordsIntoNaturalChunks(allSceneWords);
  let activeChunkIdx = chunks.findIndex((chunk) => {
    const first = chunk[0];
    const last = chunk[chunk.length - 1];
    return timeSec >= first.startSec && timeSec <= last.endSec;
  });
  if (activeChunkIdx === -1) {
    let latestPast = 0;
    for (let i = 0; i < chunks.length; i += 1) {
      if (timeSec >= chunks[i][0].startSec) latestPast = i;
    }
    activeChunkIdx = latestPast;
  }
  const sceneWords = chunks[activeChunkIdx] ?? allSceneWords.slice(0, 4);

  // Safe zone for YouTube Shorts: avoid right-side action buttons & bottom 420px metadata
  const safeLeft = 84;
  const safeRight = 132;
  const maxWidth = CANVAS_W - safeLeft - safeRight;
  const centerX = safeLeft + maxWidth / 2;

  const baseFontSize =
    style === 'hormozi' ? 80 : style === 'capcut' ? 76 : style === 'neon' ? 74 : 68;
  const sizeScale =
    captionSize === 'compact' ? 0.86 : captionSize === 'bold_xl' ? 1.14 : 1.0;
  const fontSize = Math.round(baseFontSize * sizeScale);
  const fontWeight = style === 'minimal' ? 700 : 900;
  const captionFontFamily =
    style === 'hormozi' || style === 'capcut'
      ? resolveCanvasFontFamily('montserrat')
      : 'Inter, system-ui, sans-serif';
  ctx.font = `${fontWeight} ${fontSize}px ${captionFontFamily}`;
  setCanvasLetterSpacing(ctx, style === 'hormozi' || style === 'capcut' ? '1px' : '0px');
  ctx.textBaseline = 'middle';

  const lines: Array<typeof sceneWords> = [];
  let currentLine: typeof sceneWords = [];
  let currentWidth = 0;
  const rawSpaceW = ctx.measureText(' ').width;
  // Minimum safe horizontal spacing between tokens (spaceWidth * 1.15) with stroke clearance
  const wordGap = Math.max(rawSpaceW * 1.15, fontSize * 0.36);

  for (const w of sceneWords) {
    const displayWord =
      style === 'hormozi' || style === 'capcut' ? w.word.toUpperCase() : w.word;
    const wWidth = ctx.measureText(displayWord).width;
    if (currentLine.length > 0 && currentWidth + wordGap + wWidth > maxWidth) {
      lines.push(currentLine);
      currentLine = [w];
      currentWidth = wWidth;
    } else {
      currentLine.push(w);
      currentWidth += (currentLine.length > 1 ? wordGap : 0) + wWidth;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  // Prevent orphan single word on the final wrapped line ([3, 1] -> [2, 2])
  if (lines.length >= 2) {
    const lastLine = lines[lines.length - 1];
    const prevLine = lines[lines.length - 2];
    if (lastLine.length === 1 && prevLine.length >= 3) {
      const moved = prevLine.pop();
      if (moved) lastLine.unshift(moved);
    }
  }

  const lineHeight = fontSize * 1.38;
  const blockHeight = lines.length * lineHeight;
  const anchorY = resolveCaptionAnchorY(style, captionYPos, blockHeight, showWaveform);
  const startY = anchorY - blockHeight / 2 + lineHeight / 2;

  // Dynamic soft gradient scrim behind caption block for razor-sharp contrast over bright images
  ctx.save();
  const scrimTop = startY - lineHeight * 1.15;
  const scrimBottom = startY + blockHeight + lineHeight * 0.7;
  const captionScrim = ctx.createLinearGradient(0, scrimTop, 0, scrimBottom);
  captionScrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
  captionScrim.addColorStop(0.28, 'rgba(2, 6, 23, 0.56)');
  captionScrim.addColorStop(0.72, 'rgba(2, 6, 23, 0.58)');
  captionScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = captionScrim;
  ctx.fillRect(0, scrimTop, CANVAS_W, scrimBottom - scrimTop);
  ctx.restore();

  // Minimal Glass frosted backdrop behind entire caption block
  if (style === 'minimal') {
    const padX = 44;
    const padY = 34;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(
      safeLeft - 14,
      startY - lineHeight / 2 - padY,
      maxWidth + 28,
      blockHeight + padY * 2,
      36
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    void padX;
  }

  lines.forEach((line, lineIdx) => {
    const tokenMetrics = line.map((w) => {
      const displayWord =
        style === 'hormozi' || style === 'capcut' ? w.word.toUpperCase() : w.word;
      const wWidth = ctx.measureText(displayWord).width;
      const isActive = timeSec >= w.startSec && timeSec <= w.endSec;
      const isSpoken = timeSec > w.endSec;
      const isKeyword = w.isPowerWord || isViralPowerKeyword(w.word);
      const wordProgress = isActive
        ? Math.min(1, Math.max(0, (timeSec - w.startSec) / Math.max(0.08, w.endSec - w.startSec)))
        : 0;
      const popScale = isActive ? elasticPopScale(wordProgress) : 1;
      // Symmetric horizontal padding for scaled active word so long words never overlap neighbors
      const extraPad = isActive ? Math.max(0, (popScale - 1) * wWidth * 0.52) : 0;
      return { displayWord, wWidth, isActive, isSpoken, isKeyword, popScale, extraPad };
    });

    const totalLineWidth =
      tokenMetrics.reduce((sum, m) => sum + m.wWidth + m.extraPad * 2, 0) +
      wordGap * Math.max(0, tokenMetrics.length - 1);
    let cursorX = centerX - totalLineWidth / 2;
    const y = startY + lineIdx * lineHeight;

    for (const m of tokenMetrics) {
      const { displayWord, wWidth, isActive, isSpoken, isKeyword, popScale, extraPad } = m;
      const wordCenterX = cursorX + extraPad + wWidth / 2;

      if (style === 'capcut') {
        ctx.save();
        ctx.translate(wordCenterX, y);
        if (isActive) {
          ctx.scale(popScale, popScale);

          const pillColor = isKeyword ? '#ef4444' : scene.accentHex || '#facc15';
          const padX = 18;
          const padY = 12;
          ctx.shadowColor = pillColor;
          ctx.shadowBlur = 18;
          ctx.fillStyle = pillColor;
          ctx.beginPath();
          ctx.roundRect(
            -wWidth / 2 - padX,
            -fontSize * 0.54 - padY * 0.35,
            wWidth + padX * 2,
            fontSize * 1.08 + padY * 0.7,
            20
          );
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.textAlign = 'center';
          ctx.fillStyle = isKeyword ? '#ffffff' : '#020617';
          ctx.fillText(displayWord, 0, 0);
        } else {
          ctx.textAlign = 'center';
          ctx.lineJoin = 'round';
          ctx.shadowColor = 'rgba(0,0,0,0.9)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;
          ctx.lineWidth = 12;
          ctx.strokeStyle = '#000000';
          ctx.strokeText(displayWord, 0, 0);
          ctx.fillStyle = isKeyword
            ? '#facc15'
            : isSpoken
              ? '#ffffff'
              : 'rgba(255,255,255,0.72)';
          ctx.fillText(displayWord, 0, 0);
        }
        ctx.restore();
      } else if (style === 'hormozi') {
        ctx.save();
        ctx.translate(wordCenterX, y);
        if (isActive) {
          ctx.scale(popScale, popScale);
        }
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 6;
        ctx.lineWidth = isKeyword ? 16 : 14;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(displayWord, 0, 0);
        ctx.fillStyle = isActive
          ? isKeyword
            ? '#22d3ee'
            : '#facc15'
          : isKeyword
            ? '#facc15'
            : isSpoken
              ? '#ffffff'
              : 'rgba(255,255,255,0.76)';
        ctx.fillText(displayWord, 0, 0);
        ctx.restore();
      } else if (style === 'neon') {
        ctx.save();
        ctx.translate(wordCenterX, y);
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        if (isActive) {
          ctx.scale(popScale, popScale);

          const activeAccent = isKeyword ? '#22d3ee' : scene.accentHex;
          ctx.shadowColor = activeAccent;
          ctx.shadowBlur = 32;
          ctx.fillStyle = `${activeAccent}33`;
          ctx.strokeStyle = activeAccent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-wWidth / 2 - 14, -fontSize * 0.62, wWidth + 28, fontSize * 1.24, 18);
          ctx.fill();
          ctx.stroke();

          ctx.lineWidth = 10;
          ctx.strokeStyle = 'rgba(0,0,0,0.9)';
          ctx.strokeText(displayWord, 0, 0);
          ctx.fillStyle = isKeyword ? '#fef08a' : '#ffffff';
          ctx.fillText(displayWord, 0, 0);
        } else {
          ctx.shadowColor = isKeyword ? '#22d3ee' : 'rgba(0,0,0,0.92)';
          ctx.shadowBlur = isKeyword ? 20 : 12;
          ctx.lineWidth = isKeyword ? 10 : 8;
          ctx.strokeStyle = '#000000';
          ctx.strokeText(displayWord, 0, 0);
          ctx.fillStyle = isKeyword
            ? '#22d3ee'
            : isSpoken
              ? '#e0f2fe'
              : 'rgba(255,255,255,0.68)';
          ctx.fillText(displayWord, 0, 0);
        }
        ctx.restore();
      } else {
        // Minimal Glass
        ctx.save();
        ctx.translate(wordCenterX, y);
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        if (isActive) {
          ctx.fillStyle = isKeyword ? '#facc15' : scene.accentHex;
          ctx.fillRect(-wWidth / 2, fontSize * 0.48, wWidth, 6);
          ctx.fillStyle = isKeyword ? '#fef08a' : '#ffffff';
        } else {
          ctx.fillStyle = isKeyword
            ? '#facc15'
            : isSpoken
              ? 'rgba(255,255,255,0.95)'
              : 'rgba(255,255,255,0.58)';
        }
        ctx.fillText(displayWord, 0, 0);
        ctx.restore();
      }

      cursorX += wWidth + extraPad * 2 + wordGap;
    }
  });
}

/**
 * Elastic spring pop curve: 1.0 -> 1.14 -> 1.04 so active words snap energetically.
 */
function elasticPopScale(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  if (t < 0.32) {
    // Rapid punch up 1.0 -> 1.14
    return 1 + (t / 0.32) * 0.14;
  }
  // Elastic settle 1.14 -> 1.04
  const settle = (t - 0.32) / 0.68;
  return 1.14 - Math.sin(settle * Math.PI * 0.5) * 0.1;
}

const SMART_POWER_WORDS = new Set([
  'never', 'secret', 'secrets', 'brain', 'shocking', 'million', 'millions',
  'billion', 'billions', 'stop', 'actually', 'truth', 'deadly', 'impossible',
  'hidden', 'proven', 'warning', 'danger', 'real', 'mind', 'freeze', 'wait',
  'watch', 'always', 'only', 'first', 'forever', 'instant', 'instantly',
  'nobody', 'everyone', 'weird', 'crazy', 'terrifying', 'power', 'kill',
  'kills', 'hack', 'trick', 'lies', 'fact', 'facts', 'science', 'space',
]);

function isViralPowerKeyword(rawWord: string): boolean {
  if (!rawWord) return false;
  if (/\d/.test(rawWord) || rawWord.includes('%') || rawWord.endsWith('!')) {
    return true;
  }
  const clean = rawWord.toLowerCase().replace(/[^a-z0-9]/g, '');
  return SMART_POWER_WORDS.has(clean);
}

export type ColorGradeId = 'natural' | 'teal_orange' | 'noir' | 'vibrant';

export const COLOR_GRADE_OPTIONS: Array<{
  id: ColorGradeId;
  label: string;
  desc: string;
}> = [
  { id: 'natural', label: 'Natural Clean', desc: 'נקי וטבעי' },
  { id: 'teal_orange', label: 'Cinema Teal-Orange', desc: 'קולנועי חם-קר' },
  { id: 'noir', label: 'Moody Noir', desc: 'דרמטי וכהה' },
  { id: 'vibrant', label: 'Vibrant Viral', desc: 'חי ובוהק ל-Shorts' },
];

export type CaptionSizeId = 'compact' | 'standard' | 'bold_xl';
export type CaptionYPosId = 'center' | 'lower_mid' | 'low_safe';

export const CAPTION_SIZE_OPTIONS: Array<{
  id: CaptionSizeId;
  label: string;
  desc: string;
}> = [
  { id: 'compact', label: 'Compact', desc: 'קומפקטי (86%)' },
  { id: 'standard', label: 'Standard', desc: 'סטנדרטי (100%)' },
  { id: 'bold_xl', label: 'Bold XL', desc: 'ענק ובולט (114%)' },
];

export const CAPTION_Y_POS_OPTIONS: Array<{
  id: CaptionYPosId;
  label: string;
  desc: string;
}> = [
  { id: 'center', label: 'Center', desc: 'מרכז המסך' },
  { id: 'lower_mid', label: 'Lower-Mid', desc: 'אמצע-תחתון' },
  { id: 'low_safe', label: 'Low-Safe', desc: 'נמוך ובטוח' },
];

export interface RenderMediaOptions {
  globalBgImage?: HTMLImageElement | null;
  sceneBgImages?: Record<number, HTMLImageElement | null>;
  channelWatermark?: string;
  showWatermark?: boolean;
  showWaveform?: boolean;
  waveformLevels?: number[] | null;
  showLoopCta?: boolean;
  seriesPart?: 'Part 1' | 'Part 2' | 'Part 3' | '';
  colorGrade?: ColorGradeId;
  captionSize?: CaptionSizeId;
  captionYPos?: CaptionYPosId;
}

/**
 * Draws refined, symmetrical dynamic audio waveform bars in a safe zone below
 * captions so they react cleanly to live narration without blocking text or Shorts UI.
 */
function drawAudioWaveform(
  ctx: CanvasRenderingContext2D,
  accentHex: string,
  levels: number[] | null | undefined,
  timeSec: number
) {
  const barCount = 24;
  const barWidth = 10;
  const gap = 8;
  const totalW = barCount * barWidth + (barCount - 1) * gap;
  const startX = (CANVAS_W - totalW) / 2;
  const centerY = CANVAS_H * 0.80; // Fixed safe lower band well below captions
  const maxBarH = 58;

  ctx.save();
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;

  for (let i = 0; i < barCount; i += 1) {
    const mirrorDist = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
    const envelope = 1 - mirrorDist * 0.55;

    let norm: number;
    if (levels && levels.length > 0) {
      const idx = Math.floor(mirrorDist * Math.min(levels.length - 1, 14));
      norm = Math.max(0.1, Math.min(1, levels[idx] ?? 0));
    } else {
      // Gentle resting shimmer when preview is paused
      norm = 0.14 + 0.1 * (0.5 + 0.5 * Math.sin(timeSec * 2.4 + i * 0.55));
    }

    const barH = Math.max(8, norm * maxBarH * envelope);
    const x = startX + i * (barWidth + gap);
    const y = centerY - barH / 2;

    ctx.fillStyle = norm > 0.62 ? '#ffffff' : accentHex;
    ctx.globalAlpha = 0.55 + norm * 0.42;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders a custom background image in 9:16 cover-fit mode with slow, smooth Ken Burns
 * zoom & pan motion, plus a gentle dark scrim for maximum caption readability.
 */
function drawKenBurnsImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sceneTime: number,
  sceneDuration: number,
  sceneNumber: number,
  extraZoom = 1,
  alpha = 1,
  focalY = 0.5
) {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) return;

  const clampedFocalY = Math.min(1, Math.max(0, Number.isFinite(focalY) ? focalY : 0.5));
  const hasCustomFocalY = Math.abs(clampedFocalY - 0.5) > 0.05;

  const progress = Math.min(1, Math.max(0, sceneTime / Math.max(0.5, sceneDuration)));
  // Gentle ease-in-out progress for smooth cinematic camera glide
  const smoothProgress = 0.5 - 0.5 * Math.cos(progress * Math.PI);

  const canvasRatio = CANVAS_W / CANVAS_H;
  const imgRatio = natW / natH;
  const isWideLandscape = imgRatio > canvasRatio * 1.15;

  // Smart cover-fit sizing (never stretches or distorts)
  let drawW = CANVAS_W;
  let drawH = CANVAS_H;
  if (imgRatio > canvasRatio) {
    drawH = CANVAS_H;
    drawW = CANVAS_H * imgRatio;
  } else {
    drawW = CANVAS_W;
    drawH = CANVAS_W / imgRatio;
  }

  // Gentle alternating zoom direction per scene
  const zoomIn = sceneNumber % 2 === 1;
  const baseZoomRaw = isWideLandscape
    ? zoomIn
      ? 1.03 + smoothProgress * 0.05
      : 1.08 - smoothProgress * 0.05
    : zoomIn
      ? 1.04 + smoothProgress * 0.09
      : 1.13 - smoothProgress * 0.09;
  // Slightly deepen zoom when a custom vertical focal point is picked on landscape photos
  const baseZoom = isWideLandscape && hasCustomFocalY ? Math.max(baseZoomRaw, 1.18) : baseZoomRaw;
  const zoom = baseZoom * extraZoom;

  // Maximum safe pan distance so black bars can never appear at edges
  const maxPanX = Math.max(0, (drawW * zoom - CANVAS_W) / 2 - 4);
  const maxPanY = Math.max(0, (drawH * zoom - CANVAS_H) / 2 - 4);

  const panDirX = sceneNumber % 2 === 1 ? 1 : -1;
  const panDirY = sceneNumber % 3 === 0 ? -1 : 1;

  // Landscape photos get slow cinematic horizontal panning across the center crop
  const targetPanX = isWideLandscape
    ? (smoothProgress - 0.5) * Math.min(maxPanX * 1.35, 220) * panDirX
    : (smoothProgress - 0.5) * Math.min(maxPanX, 34) * panDirX;
  const targetPanY = isWideLandscape
    ? (smoothProgress - 0.5) * Math.min(maxPanY, 16) * panDirY
    : (smoothProgress - 0.5) * Math.min(maxPanY, 26) * panDirY;

  // Shift crop vertically toward focalY (0.2 = top, 0.5 = center, 0.8 = bottom)
  const baseOffsetY = (0.5 - clampedFocalY) * Math.max(0, drawH * zoom - CANVAS_H);

  const panX = Math.max(-maxPanX, Math.min(maxPanX, targetPanX));
  const panY = Math.max(-maxPanY, Math.min(maxPanY, baseOffsetY + targetPanY));

  const clampedAlpha = Math.max(0, Math.min(1, alpha));

  // Fast, smooth edge backdrop during zoom-punch / crossfade (avoids CPU-blocking ctx.filter blur at 1080x1920)
  if (Math.abs(extraZoom - 1) > 0.015) {
    ctx.save();
    ctx.globalAlpha = clampedAlpha * 0.45;
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
    ctx.scale(1.18, 1.18);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = clampedAlpha;
  ctx.translate(CANVAS_W / 2 + panX, CANVAS_H / 2 + panY);
  ctx.scale(zoom, zoom);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

/**
 * Applies a subtle unified cinematic color grade & readability scrim so all 5 scene
 * images (regardless of source) look like one cohesive high-production Short.
 */
function drawUnifiedColorGrade(
  ctx: CanvasRenderingContext2D,
  colorGrade: ColorGradeId = 'teal_orange'
) {
  ctx.save();

  if (colorGrade === 'noir') {
    // Subtle moody desaturation + deep cool contrast using fast composite layer
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalCompositeOperation = 'source-over';
    const noirTint = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    noirTint.addColorStop(0, 'rgba(2, 6, 23, 0.25)');
    noirTint.addColorStop(1, 'rgba(9, 9, 11, 0.42)');
    ctx.fillStyle = noirTint;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else if (colorGrade === 'vibrant') {
    // Punchy Shorts vibrancy using fast soft-light gradient (no CPU blur)
    ctx.globalCompositeOperation = 'soft-light';
    const vibGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    vibGrad.addColorStop(0, 'rgba(6, 182, 212, 0.34)');
    vibGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.22)');
    vibGrad.addColorStop(1, 'rgba(250, 204, 21, 0.3)');
    ctx.fillStyle = vibGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalCompositeOperation = 'source-over';
  } else if (colorGrade === 'natural') {
    // Clean, minimal subtle warm-neutral clarity
    const clean = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    clean.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
    clean.addColorStop(1, 'rgba(2, 6, 23, 0.12)');
    ctx.fillStyle = clean;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else {
    // Cinema Teal-Orange (default)
    ctx.globalCompositeOperation = 'soft-light';
    const grade = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    grade.addColorStop(0, 'rgba(14, 165, 233, 0.28)');
    grade.addColorStop(0.5, 'rgba(15, 23, 42, 0.08)');
    grade.addColorStop(1, 'rgba(245, 158, 11, 0.26)');
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Soft dark readability scrim so captions pop cleanly over any photo
  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  if (colorGrade === 'noir') {
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
    scrim.addColorStop(0.45, 'rgba(2, 6, 23, 0.34)');
    scrim.addColorStop(0.75, 'rgba(2, 6, 23, 0.6)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0.82)');
  } else if (colorGrade === 'natural') {
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0.36)');
    scrim.addColorStop(0.45, 'rgba(2, 6, 23, 0.16)');
    scrim.addColorStop(0.75, 'rgba(2, 6, 23, 0.42)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0.64)');
  } else {
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0.5)');
    scrim.addColorStop(0.45, 'rgba(2, 6, 23, 0.28)');
    scrim.addColorStop(0.75, 'rgba(2, 6, 23, 0.52)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0.72)');
  }
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.restore();
}

function drawChannelWatermark(ctx: CanvasRenderingContext2D, watermark?: string) {
  const label = watermark?.trim();
  if (!label) return;

  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const paddingX = 18;
  const w = Math.min(340, ctx.measureText(label).width + paddingX * 2);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(54, 168, w, 42, 21);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(label, 54 + paddingX, 189, w - paddingX * 2);
  ctx.restore();
}

export function drawShortFrame(
  ctx: CanvasRenderingContext2D,
  short: OneClickShortData,
  timeSec: number,
  state: SceneVisualState,
  captionStyle: CaptionStyleId,
  media?: RenderMediaOptions
) {
  ctx.direction = 'ltr';
  const { scene, sceneTime } = getSceneTiming(short.scenes, timeSec);
  const progress = Math.min(1, Math.max(0, timeSec / short.totalDurationSec));
  const sceneIdx = short.scenes.findIndex((s) => s.sceneNumber === scene.sceneNumber);
  const prevScene = sceneIdx > 0 ? short.scenes[sceneIdx - 1] : null;
  const customImg =
    media?.sceneBgImages?.[scene.sceneNumber] ?? media?.globalBgImage ?? null;
  const prevImg = prevScene
    ? (media?.sceneBgImages?.[prevScene.sceneNumber] ?? media?.globalBgImage ?? null)
    : null;

  // Smooth 200ms Crossfade + Whip-Zoom transition between outgoing & incoming scenes
  const CROSSFADE_SEC = 0.2;
  const isCrossfading = Boolean(prevScene && sceneTime < CROSSFADE_SEC);
  const rawT = isCrossfading ? Math.min(1, Math.max(0, sceneTime / CROSSFADE_SEC)) : 1;
  // Ease-out cubic for snappy whip-zoom deceleration
  const easeT = 1 - Math.pow(1 - rawT, 3);

  ctx.save();
  // Clear canvas base
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 1a. Outgoing scene during 200ms crossfade + whip-zoom out
  if (isCrossfading && prevScene) {
    const outgoingZoom = 1 + easeT * 0.14;
    if (prevImg) {
      drawKenBurnsImage(
        ctx,
        prevImg,
        prevScene.durationSec,
        prevScene.durationSec,
        prevScene.sceneNumber,
        outgoingZoom,
        1 - easeT,
        prevScene.focalY ?? 0.5
      );
    } else {
      ctx.save();
      ctx.globalAlpha = 1 - easeT;
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.scale(outgoingZoom, outgoingZoom);
      ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
      drawCategoryBackground(ctx, short.category, prevScene, timeSec, state);
      ctx.restore();
    }
  }

  // 1b. Incoming scene with whip-zoom deceleration into steady Ken Burns
  const incomingWhipZoom = isCrossfading ? 1.16 - easeT * 0.16 : 1;
  if (customImg) {
    drawKenBurnsImage(
      ctx,
      customImg,
      sceneTime,
      scene.durationSec,
      scene.sceneNumber,
      incomingWhipZoom,
      isCrossfading ? easeT : 1,
      scene.focalY ?? 0.5
    );
  } else {
    ctx.save();
    if (isCrossfading) {
      ctx.globalAlpha = easeT;
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.scale(incomingWhipZoom, incomingWhipZoom);
      ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
    }
    drawCategoryBackground(ctx, short.category, scene, timeSec, state);
    ctx.restore();
  }

  // 1c. Unified cinematic Color Grade + readability scrim
  drawUnifiedColorGrade(ctx, media?.colorGrade);

  // 2. Central animated vector icon ONLY when no real background photo is present
  if (!customImg) {
    drawCentralVectorIcon(ctx, scene.sceneNumber, scene.accentHex, timeSec, scene.iconType);
  }
  ctx.restore();

  // 3. Cinematic radial vignette
  drawCinematicVignette(ctx);

  // 3.5 Subtle animated Film Grain texture so photos feel alive & cinematic
  drawSubtleFilmGrain(ctx, timeSec);

  // 4. Glowing top progress bar tuned to scene/category accent color
  const barX = 54;
  const barY = 48;
  const barW = CANVAS_W - 108;
  const barH = 9;
  const filledW = Math.max(0, Math.min(barW, barW * progress));
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, barH / 2);
  ctx.fill();
  if (filledW > 2) {
    ctx.shadowColor = scene.accentHex;
    ctx.shadowBlur = 16;
    ctx.fillStyle = scene.accentHex;
    ctx.beginPath();
    ctx.roundRect(barX, barY, filledW, barH, barH / 2);
    ctx.fill();
    // Crisp glowing leading dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(barX + filledW, barY + barH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Animated Fact Pill in top safe corner with smooth slide-in entrance on every scene
  const factPillLabels = ['HOOK', 'FACT 1', 'FACT 2', 'THE TWIST', 'LOOP CTA'];
  const pillText = factPillLabels[scene.sceneNumber - 1] ?? scene.label;
  const slideT = Math.min(1, Math.max(0, sceneTime / 0.28));
  const slideEase = 1 - Math.pow(1 - slideT, 3);
  const slideOffsetX = (1 - slideEase) * -90;
  const pillHighlight = scene.sceneNumber > 1 && sceneTime < 0.35;

  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * slideEase;
  ctx.translate(64 + slideOffsetX, 118);
  ctx.font = '900 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const dotSpace = 28;
  const badgeW = Math.max(176, ctx.measureText(pillText).width + 58 + dotSpace);
  if (pillHighlight || scene.sceneNumber === 1) {
    ctx.shadowColor = scene.accentHex;
    ctx.shadowBlur = 20;
  }
  ctx.fillStyle = pillHighlight ? scene.accentHex : 'rgba(2, 6, 23, 0.78)';
  ctx.strokeStyle = pillHighlight ? '#ffffff' : scene.accentHex;
  ctx.lineWidth = pillHighlight ? 3 : 2.5;
  ctx.beginPath();
  ctx.roundRect(0, -28, badgeW, 56, 28);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Live indicator dot
  ctx.fillStyle = pillHighlight ? '#020617' : scene.accentHex;
  ctx.beginPath();
  ctx.arc(28, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pillHighlight ? '#020617' : '#ffffff';
  ctx.fillText(pillText, 48, 1);
  ctx.restore();

  // 6. Optional refined Channel Watermark in top-left safe zone
  if (media?.showWatermark !== false) {
    drawChannelWatermark(ctx, media?.channelWatermark);
  }

  // 6.2 Optional Series Badge (Part 1 / Part 2 / Part 3) in top-right safe zone
  drawSeriesBadge(ctx, media?.seriesPart);

  // 6.5 Animated scroll-stopping Hook Card during the opening 2.2 seconds
  if (timeSec >= 0 && timeSec < 2.2) {
    drawAnimatedHookCard(ctx, short, timeSec, media?.seriesPart);
  }

  // 6.8 Subtle audio-reactive radial gradient glow behind captions (zero CPU blur)
  drawCaptionAudioGlow(
    ctx,
    scene.accentHex,
    media?.waveformLevels,
    timeSec,
    captionStyle,
    media?.captionYPos,
    media?.showWaveform !== false
  );

  // 7. Viral styled captions in YouTube Shorts safe zone
  drawCaptions(
    ctx,
    short,
    scene,
    timeSec,
    captionStyle,
    media?.captionSize,
    media?.captionYPos,
    media?.showWaveform !== false
  );

  // 7.5 Optional real-time Audio Waveform visualizer (safe band below captions)
  if (media?.showWaveform) {
    drawAudioWaveform(ctx, scene.accentHex, media.waveformLevels, timeSec);
  }

  // 7.8 Optional subtle Loop CTA badge in the final 1.2s of Scene 5 (safe zone)
  const isLastScene = scene.sceneNumber === short.scenes.length;
  const remainingInScene = scene.durationSec - sceneTime;
  if (media?.showLoopCta !== false && isLastScene && remainingInScene <= 1.2 && remainingInScene >= 0) {
    const enterT = Math.min(1, Math.max(0, (1.2 - remainingInScene) / 0.25));
    const easeIn = 1 - Math.pow(1 - enterT, 3);
    const bounceY = Math.sin(timeSec * 8) * 5;
    ctx.save();
    ctx.globalAlpha = easeIn;
    ctx.translate(CANVAS_W / 2, CANVAS_H * 0.84 + (1 - easeIn) * 28 + bounceY);
    ctx.font = '800 30px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ctaLabel = '↑ Subscribe for Part 2';
    const ctaW = ctx.measureText(ctaLabel).width + 64;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-ctaW / 2, -30, ctaW, 60, 30);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ctaLabel, 0, 1);
    ctx.restore();
  }

  // 8. Customizable bottom brand text (hidden completely when showWatermark === false for White-Label)
  if (media?.showWatermark !== false) {
    const footerBrand =
      media?.channelWatermark?.trim().toUpperCase() || 'AGENT CITY GLOBAL';
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.44)';
    ctx.fillText(footerBrand, CANVAS_W / 2, CANVAS_H - 96);
    ctx.restore();
  }

  // 9. Subtle cinematic light pulse on scene cuts (complements 200ms crossfade + whip-zoom)
  if (scene.sceneNumber > 1 && sceneTime < 0.2) {
    const flashAlpha = (1 - sceneTime / 0.2) * 0.14;
    ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 128;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const img = octx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 28; // ultra-fine subtle noise
  }
  octx.putImageData(img, 0, 0);
  cachedGrainCanvas = off;
  return off;
}

function drawSubtleFilmGrain(ctx: CanvasRenderingContext2D, timeSec: number) {
  const grain = getGrainCanvas();
  if (!grain) return;
  const pat = ctx.createPattern(grain, 'repeat');
  if (!pat) return;
  const frameTick = Math.floor(timeSec * 24);
  const shiftX = (frameTick * 37) % 128;
  const shiftY = (frameTick * 53) % 128;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.translate(-shiftX, -shiftY);
  ctx.fillStyle = pat;
  ctx.fillRect(shiftX, shiftY, CANVAS_W, CANVAS_H);
  ctx.restore();
}

function drawCaptionAudioGlow(
  ctx: CanvasRenderingContext2D,
  accentHex: string,
  levels: number[] | null | undefined,
  timeSec: number,
  captionStyle: CaptionStyleId,
  captionYPos: CaptionYPosId = 'lower_mid',
  showWaveform = true
) {
  let energy = 0.22 + 0.12 * (0.5 + 0.5 * Math.sin(timeSec * 3.1));
  if (levels && levels.length > 0) {
    const sampleCount = Math.min(levels.length, 16);
    let sum = 0;
    for (let i = 0; i < sampleCount; i += 1) {
      sum += levels[i] ?? 0;
    }
    energy = Math.max(0.18, Math.min(1, sum / sampleCount));
  }

  const anchorY = resolveCaptionAnchorY(captionStyle, captionYPos, 150, showWaveform);
  const radiusX = 460 + energy * 110;
  const radiusY = 200 + energy * 55;
  const alpha = 0.14 + energy * 0.18;

  ctx.save();
  ctx.translate(CANVAS_W / 2, anchorY);
  ctx.scale(1, radiusY / radiusX);
  const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, radiusX);
  grad.addColorStop(0, `${accentHex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
  grad.addColorStop(0.55, `${accentHex}14`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeriesBadge(
  ctx: CanvasRenderingContext2D,
  seriesPart?: 'Part 1' | 'Part 2' | 'Part 3' | ''
) {
  const label = seriesPart?.trim().toUpperCase();
  if (!label) return;

  const montserratStack = resolveCanvasFontFamily('montserrat');
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `800 22px ${montserratStack}`;
  setCanvasLetterSpacing(ctx, '1.2px');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const padX = 22;
  const w = Math.max(128, ctx.measureText(label).width + padX * 2);
  const h = 44;
  const x = CANVAS_W - 54 - w;
  const y = 167;

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(1, '#f97316');

  ctx.shadowColor = 'rgba(249, 115, 22, 0.45)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  setCanvasLetterSpacing(ctx, '0px');
  ctx.restore();
}

function drawAnimatedHookCard(
  ctx: CanvasRenderingContext2D,
  short: OneClickShortData,
  timeSec: number,
  seriesPart?: 'Part 1' | 'Part 2' | 'Part 3' | ''
) {
  // 180ms bouncy ease-out-back pop-in, smooth 250ms fade + slide-up exit (1.95s -> 2.20s)
  const enterT = Math.min(1, Math.max(0, timeSec / 0.18));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const enterScale = 0.8 + 0.2 * (1 + c3 * Math.pow(enterT - 1, 3) + c1 * Math.pow(enterT - 1, 2));

  const exitProgress = timeSec > 1.95 ? Math.min(1, Math.max(0, (timeSec - 1.95) / 0.25)) : 0;
  const exitEase = exitProgress * exitProgress; // Smooth acceleration upward on exit
  const exitAlpha = 1 - exitEase;
  const exitSlideY = -46 * exitEase;

  const alpha = Math.min(enterT * 1.4, 1) * exitAlpha;
  if (alpha <= 0.01) return;

  const hookText = (short.hookEnglish || short.scenes[0]?.text || short.topic).trim();
  const cardW = CANVAS_W - 140;
  const centerX = CANVAS_W / 2;
  const centerY = CANVAS_H * 0.27 + exitSlideY;
  const montserratStack = resolveCanvasFontFamily('montserrat');
  const accentHex = short.scenes[0]?.accentHex || '#22d3ee';

  ctx.save();
  ctx.direction = 'ltr';
  ctx.globalAlpha = alpha;
  ctx.translate(centerX, centerY);
  ctx.scale(enterScale, enterScale);

  // Measure wrapped Hook headline (max 3 lines) in Montserrat 800
  ctx.font = `800 42px ${montserratStack}`;
  setCanvasLetterSpacing(ctx, '0.6px');
  const maxTextW = cardW - 76;
  const words = hookText.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width > maxTextW && line) {
      lines.push(line);
      line = w;
      if (lines.length === 2) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines.length < 3) lines.push(line);

  const lineH = 54;
  const cardH = Math.max(152, lines.length * lineH + 92);

  // Dark elevated card with thin gradient border
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
  const borderGrad = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
  borderGrad.addColorStop(0, accentHex);
  borderGrad.addColorStop(0.5, '#facc15');
  borderGrad.addColorStop(1, '#ef4444');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 30);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  // Bold red-gold alert tag on top border of Hook Card
  const tagText = seriesPart?.trim()
    ? `🔥 ${short.category.toUpperCase()} · ${seriesPart.trim().toUpperCase()}`
    : `🔥 ${short.category.toUpperCase()}`;
  ctx.font = `800 22px ${montserratStack}`;
  const tagW = Math.min(cardW - 80, ctx.measureText(tagText).width + 54);
  const tagGrad = ctx.createLinearGradient(-tagW / 2, -cardH / 2 - 22, tagW / 2, -cardH / 2 + 22);
  tagGrad.addColorStop(0, '#ef4444');
  tagGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = tagGrad;
  ctx.beginPath();
  ctx.roundRect(-tagW / 2, -cardH / 2 - 23, tagW, 46, 23);
  ctx.fill();

  ctx.fillStyle = '#020617';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, 0, -cardH / 2);

  // Crisp Hook text lines (Montserrat 800, strict LTR)
  ctx.font = `800 42px ${montserratStack}`;
  ctx.fillStyle = '#fef08a';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#000000';
  const startY = -((lines.length - 1) * lineH) / 2 + 12;
  lines.forEach((ln, idx) => {
    const y = startY + idx * lineH;
    ctx.strokeText(ln, 0, y);
    ctx.fillText(ln, 0, y);
  });

  setCanvasLetterSpacing(ctx, '0px');
  ctx.restore();
}

export type ThumbnailVariant = 'A' | 'B';

export function drawThumbnailFrame(
  ctx: CanvasRenderingContext2D,
  short: OneClickShortData,
  state: SceneVisualState,
  captionStyle: CaptionStyleId,
  media?: RenderMediaOptions,
  variant: ThumbnailVariant = 'A'
) {
  ctx.direction = 'ltr';
  const hookScene = short.scenes[0];
  const customImg =
    media?.sceneBgImages?.[1] ?? media?.globalBgImage ?? null;

  if (customImg) {
    drawKenBurnsImage(
      ctx,
      customImg,
      0.5,
      hookScene.durationSec,
      1,
      1,
      1,
      hookScene.focalY ?? 0.5
    );
  } else {
    drawCategoryBackground(ctx, short.category, hookScene, 1.4, state);
  }

  if (!customImg) {
    drawCentralVectorIcon(ctx, 1, hookScene.accentHex, 1.4, hookScene.iconType);
  }
  drawCinematicVignette(ctx);

  const headline = short.titleEnglish.toUpperCase();
  const catLabel = short.category.toUpperCase();

  if (variant === 'B') {
    // Style B: Split Drama — glowing top ribbon bar + dramatic center band + giant centered headline
    drawUnifiedColorGrade(ctx, media?.colorGrade);

    ctx.save();
    const bannerH = 148;
    const bannerGrad = ctx.createLinearGradient(0, 0, CANVAS_W, bannerH);
    bannerGrad.addColorStop(0, '#dc2626');
    bannerGrad.addColorStop(0.55, '#f59e0b');
    bannerGrad.addColorStop(1, '#dc2626');
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 32;
    ctx.fillStyle = bannerGrad;
    ctx.fillRect(0, 0, CANVAS_W, bannerH);
    ctx.shadowBlur = 0;

    ctx.font = '900 44px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#020617';
    ctx.fillText(`⚡ ${catLabel} ⚡`, CANVAS_W / 2, bannerH / 2 + 4);
    ctx.restore();

    // Dramatic center dark split band
    const bandY = CANVAS_H * 0.36;
    const bandH = CANVAS_H * 0.32;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.fillRect(0, bandY, CANVAS_W, bandH);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, bandY, CANVAS_W, 8);
    ctx.fillRect(0, bandY + bandH - 8, CANVAS_W, 8);
    ctx.restore();

    ctx.save();
    ctx.font = `400 98px ${resolveCanvasFontFamily('anton')}`;
    setCanvasLetterSpacing(ctx, '1.5px');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const words = headline.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > CANVAS_W - 120 && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    const lineH = 104;
    const startY = bandY + bandH / 2 - ((Math.min(4, lines.length) - 1) * lineH) / 2;
    lines.slice(0, 4).forEach((ln, idx) => {
      const y = startY + idx * lineH;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(ln, CANVAS_W / 2, y);
      ctx.fillStyle = idx % 2 === 0 ? '#facc15' : '#ffffff';
      ctx.fillText(ln, CANVAS_W / 2, y);
    });
    ctx.restore();

    if (media?.showWatermark !== false) {
      drawChannelWatermark(ctx, media?.channelWatermark);
    }
    return;
  }

  // Style A: Big Bold Hook over Scene 1 image with high contrast
  if (media?.showWatermark !== false) {
    drawChannelWatermark(ctx, media?.channelWatermark);
  }

  // Bold category pill
  ctx.save();
  ctx.font = '800 32px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pillW = ctx.measureText(catLabel).width + 72;
  ctx.fillStyle = hookScene.accentHex;
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - pillW / 2, 150, pillW, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.fillText(catLabel, CANVAS_W / 2, 182);
  ctx.restore();

  // Giant high-CTR Hook text
  ctx.save();
  ctx.font = `400 104px ${resolveCanvasFontFamily('anton')}`;
  setCanvasLetterSpacing(ctx, '1.5px');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = headline.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > CANVAS_W - 150 && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineH = 108;
  const startY = CANVAS_H * 0.62 - ((lines.length - 1) * lineH) / 2;

  lines.slice(0, 4).forEach((ln, idx) => {
    const y = startY + idx * lineH;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(ln, CANVAS_W / 2, y);
    ctx.fillStyle =
      captionStyle === 'neon'
        ? '#e0f2fe'
        : idx % 2 === 0
          ? '#facc15'
          : '#ffffff';
    ctx.fillText(ln, CANVAS_W / 2, y);
  });
  ctx.restore();
}
