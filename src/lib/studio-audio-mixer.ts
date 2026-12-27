import type { ShortScene } from '@/lib/one-click-short';

export type MusicMoodId = 'epic' | 'energy' | 'lofi' | 'voice_only';

export interface MusicMoodOption {
  id: MusicMoodId;
  label: string;
  description: string;
}

export const MUSIC_MOODS: MusicMoodOption[] = [
  { id: 'epic', label: 'Epic Cinematic', description: 'פאדים עמוקים ותופי מתח' },
  { id: 'energy', label: 'High-Energy Pulse', description: 'ביט קצבי ומהיר ל-Shorts' },
  { id: 'lofi', label: 'Lo-Fi Mystery', description: 'אווירה מסתורית ועדינה' },
  { id: 'voice_only', label: 'Voice Only', description: 'קריינות בלבד (ללא מוזיקה)' },
];

export const NARRATION_SPEEDS = [0.95, 1.0, 1.05, 1.1, 1.15, 1.2] as const;
export type NarrationSpeed = (typeof NARRATION_SPEEDS)[number];

export interface AudioMixConfig {
  mood: MusicMoodId;
  speed: NarrationSpeed;
  /** 0.0 to 1.0 — music level relative to voice */
  musicVolume: number;
  /** 0.5 to 1.5 — voiceover gain multiplier */
  voiceVolume: number;
  /** Enable subtle Whoosh & Pop transitions */
  sfxEnabled: boolean;
  /** 0.0 to 1.0 — SFX volume multiplier (default 0.75) */
  sfxVolume?: number;
}

export interface ActiveMixSession {
  stop: () => void;
  audioContext: AudioContext;
  mediaStream: MediaStream | null;
  analyser: AnalyserNode;
  durationSec: number;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 0.5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Plays a crisp, airy Whoosh sweep at the scheduled AudioContext time.
 */
function scheduleWhoosh(
  ctx: AudioContext,
  destination: AudioNode,
  when: number,
  noiseBuffer: AudioBuffer,
  volume = 0.22
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.6, when);
  filter.frequency.setValueAtTime(260, when);
  filter.frequency.exponentialRampToValueAtTime(2200, when + 0.14);
  filter.frequency.exponentialRampToValueAtTime(420, when + 0.34);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(volume, when + 0.09);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.36);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  src.start(when);
  src.stop(when + 0.38);
}

/**
 * Plays a subtle, clean Pop cue right at the hook or scene cut.
 */
function schedulePop(
  ctx: AudioContext,
  destination: AudioNode,
  when: number,
  volume = 0.18
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, when);
  osc.frequency.exponentialRampToValueAtTime(180, when + 0.085);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(volume, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.095);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(when);
  osc.stop(when + 0.11);
}

/**
 * Plays a short, subtle 180ms opening chord synced with the Hook Card entrance
 * to capture attention inside the first 2 seconds.
 */
function scheduleHookChord(
  ctx: AudioContext,
  destination: AudioNode,
  when: number,
  volume = 0.14
) {
  const freqs = [261.63, 329.63, 392.0]; // Warm C-major triad
  for (let idx = 0; idx < freqs.length; idx += 1) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freqs[idx], when);

    const noteVol = volume / (idx === 0 ? 1 : 1.35);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(noteVol, when + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);

    osc.connect(g);
    g.connect(destination);
    osc.start(when);
    osc.stop(when + 0.2);
  }
}

/**
 * Schedules a royalty-free synthesized background music bed across the video duration.
 */
function scheduleMusicBed(
  ctx: AudioContext,
  destination: AudioNode,
  mood: MusicMoodId,
  startAt: number,
  durationSec: number,
  noiseBuffer: AudioBuffer
): Array<() => void> {
  if (mood === 'voice_only' || durationSec <= 0.1) return [];

  const cleanupFns: Array<() => void> = [];

  if (mood === 'epic') {
    // Deep cinematic sub drone + slow minor chord pad + dramatic sub pulse
    const chordProgression = [
      [110.0, 130.81, 164.81], // Am
      [87.31, 110.0, 130.81],  // F
      [130.81, 164.81, 196.0], // C
      [98.0, 123.47, 146.83],  // G
    ];

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(920, startAt);
    masterFilter.connect(destination);

    // Subtle evolving drone
    const droneOsc = ctx.createOscillator();
    const droneGain = ctx.createGain();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.setValueAtTime(55, startAt);
    droneGain.gain.setValueAtTime(0.0001, startAt);
    droneGain.gain.linearRampToValueAtTime(0.16, startAt + 0.6);
    droneGain.gain.setValueAtTime(0.16, startAt + Math.max(0.6, durationSec - 0.8));
    droneGain.gain.linearRampToValueAtTime(0.0001, startAt + durationSec);
    droneOsc.connect(droneGain);
    droneGain.connect(masterFilter);
    droneOsc.start(startAt);
    droneOsc.stop(startAt + durationSec + 0.05);
    cleanupFns.push(() => {
      try {
        droneOsc.stop();
      } catch {
        // Already stopped
      }
    });

    // Pad chords every 3.6 seconds
    const chordLen = 3.6;
    let chordIdx = 0;
    for (let t = 0; t < durationSec; t += chordLen) {
      const notes = chordProgression[chordIdx % chordProgression.length];
      chordIdx += 1;
      const w = startAt + t;
      const segDur = Math.min(chordLen + 0.4, durationSec - t + 0.1);
      for (const freq of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, w);
        g.gain.setValueAtTime(0.0001, w);
        g.gain.linearRampToValueAtTime(0.09, w + 0.45);
        g.gain.linearRampToValueAtTime(0.0001, w + segDur);
        osc.connect(g);
        g.connect(masterFilter);
        osc.start(w);
        osc.stop(w + segDur + 0.05);
      }
    }

    // Cinematic low pulse every 1.2s
    for (let t = 0; t < durationSec; t += 1.2) {
      const w = startAt + t;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, w);
      osc.frequency.exponentialRampToValueAtTime(38, w + 0.35);
      g.gain.setValueAtTime(0.28, w);
      g.gain.exponentialRampToValueAtTime(0.0001, w + 0.48);
      osc.connect(g);
      g.connect(destination);
      osc.start(w);
      osc.stop(w + 0.5);
    }

    return cleanupFns;
  }

  if (mood === 'energy') {
    // Punchy Shorts pulse (~125 BPM -> 0.48s beat) + crisp hi-hat ticks + arpeggio
    const stepDur = 0.24;
    const arpNotes = [220, 261.63, 329.63, 392.0, 329.63, 261.63, 293.66, 349.23];
    const bassNotes = [110, 110, 130.81, 146.83];

    let step = 0;
    for (let t = 0; t < durationSec; t += stepDur) {
      const w = startAt + t;

      // Kick / bass on every even step
      if (step % 2 === 0) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        const bassFreq = bassNotes[Math.floor(step / 4) % bassNotes.length];
        kick.type = 'triangle';
        kick.frequency.setValueAtTime(bassFreq * 1.4, w);
        kick.frequency.exponentialRampToValueAtTime(bassFreq * 0.55, w + 0.14);
        kGain.gain.setValueAtTime(0.26, w);
        kGain.gain.exponentialRampToValueAtTime(0.0001, w + 0.21);
        kick.connect(kGain);
        kGain.connect(destination);
        kick.start(w);
        kick.stop(w + 0.22);
      }

      // Subtle crisp hi-hat on off-beats
      if (step % 2 === 1) {
        const hat = ctx.createBufferSource();
        hat.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6500, w);
        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.05, w);
        hGain.gain.exponentialRampToValueAtTime(0.0001, w + 0.05);
        hat.connect(hp);
        hp.connect(hGain);
        hGain.connect(destination);
        hat.start(w);
        hat.stop(w + 0.06);
      }

      // Bright plucky synth arpeggio
      const arp = ctx.createOscillator();
      const arpFilter = ctx.createBiquadFilter();
      const arpGain = ctx.createGain();
      arp.type = 'square';
      arp.frequency.setValueAtTime(arpNotes[step % arpNotes.length], w);
      arpFilter.type = 'lowpass';
      arpFilter.frequency.setValueAtTime(1400, w);
      arpGain.gain.setValueAtTime(0.05, w);
      arpGain.gain.exponentialRampToValueAtTime(0.0001, w + 0.18);
      arp.connect(arpFilter);
      arpFilter.connect(arpGain);
      arpGain.connect(destination);
      arp.start(w);
      arp.stop(w + 0.19);

      step += 1;
    }

    return cleanupFns;
  }

  // mood === 'lofi' — Mysterious, mellow filtered minor chords + slow gentle pulse
  const lofiChords = [
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [123.47, 146.83, 196.0, 246.94], // G6-like mysterious
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [110.0, 130.81, 164.81, 196.0],  // Am7
  ];

  const lofiFilter = ctx.createBiquadFilter();
  lofiFilter.type = 'lowpass';
  lofiFilter.frequency.setValueAtTime(640, startAt);
  lofiFilter.connect(destination);

  const chordDur = 3.2;
  let cIdx = 0;
  for (let t = 0; t < durationSec; t += chordDur) {
    const chord = lofiChords[cIdx % lofiChords.length];
    cIdx += 1;
    const w = startAt + t;
    const segDur = Math.min(chordDur, durationSec - t + 0.1);
    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, w);
      g.gain.setValueAtTime(0.0001, w);
      g.gain.linearRampToValueAtTime(0.075, w + 0.25);
      g.gain.exponentialRampToValueAtTime(0.015, w + segDur);
      osc.connect(g);
      g.connect(lofiFilter);
      osc.start(w);
      osc.stop(w + segDur + 0.05);
    }

    // Soft mystery pulse on the start of every bar
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(73.42, w);
    sGain.gain.setValueAtTime(0.18, w);
    sGain.gain.exponentialRampToValueAtTime(0.0001, w + 0.65);
    sub.connect(sGain);
    sGain.connect(lofiFilter);
    sub.start(w);
    sub.stop(w + 0.7);
  }

  return cleanupFns;
}

/**
 * Applies automatic Audio Ducking to the music gain node based on the decoded
 * voiceover buffer's actual amplitude envelope (falls back to clean ducking during
 * the whole speech window if no buffer is provided).
 */
function applyAutoDucking(
  ctx: AudioContext,
  musicGain: GainNode,
  startAt: number,
  totalDurationSec: number,
  baseMusicLevel: number,
  voiceBuffer: AudioBuffer | null,
  speed: number,
  offsetSec: number
) {
  const unducked = Math.max(0.0001, baseMusicLevel);
  const ducked = Math.max(0.0001, baseMusicLevel * 0.26); // Drop music ~-12dB while speaking

  musicGain.gain.setValueAtTime(unducked, startAt);

  if (!voiceBuffer) {
    // Gentle swell in/out when voice buffer isn't present
    musicGain.gain.linearRampToValueAtTime(unducked, startAt + Math.min(0.4, totalDurationSec));
    return;
  }

  const channelData = voiceBuffer.getChannelData(0);
  const sampleRate = voiceBuffer.sampleRate;
  const windowSec = 0.12;
  const windowSamples = Math.max(1, Math.floor(sampleRate * windowSec * speed));
  const startSample = Math.floor(offsetSec * sampleRate * speed);

  let isSpeaking = false;
  let elapsed = 0;

  for (let s = startSample; s < channelData.length && elapsed < totalDurationSec; s += windowSamples) {
    let sumSq = 0;
    const end = Math.min(channelData.length, s + windowSamples);
    const count = Math.max(1, end - s);
    for (let i = s; i < end; i += 1) {
      const sample = channelData[i];
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / count);
    const speakingNow = rms > 0.018;

    if (speakingNow !== isSpeaking) {
      isSpeaking = speakingNow;
      const targetTime = startAt + elapsed;
      const targetVal = isSpeaking ? ducked : unducked;
      const rampTime = isSpeaking ? 0.08 : 0.28;
      musicGain.gain.cancelScheduledValues(targetTime);
      musicGain.gain.linearRampToValueAtTime(targetVal, targetTime + rampTime);
    }

    elapsed += windowSec;
  }

  // Smoothly restore music level as narration ends (nice loopable tail)
  const endTime = startAt + totalDurationSec;
  musicGain.gain.setTargetAtTime(unducked, Math.max(startAt, endTime - 0.6), 0.18);
}

/**
 * Starts a complete mixed audio session (Voiceover + Auto-Ducked Royalty-Free Music + Transition SFX)
 * routed to either the live speakers (`destination = null`) or a `MediaStreamAudioDestinationNode` for recording.
 */
export async function startStudioAudioMix(params: {
  recordToStream?: boolean;
  externalAudioContext?: AudioContext | null;
  totalDurationSec: number;
  scenes: ShortScene[];
  voiceArrayBuffer: ArrayBuffer | null;
  sceneAudioBuffers?: Array<ArrayBuffer | null>;
  config: AudioMixConfig;
  offsetSec?: number;
}): Promise<ActiveMixSession> {
  const {
    recordToStream = false,
    externalAudioContext = null,
    totalDurationSec,
    scenes,
    voiceArrayBuffer,
    sceneAudioBuffers,
    config,
  } = params;
  const offsetSec = Math.max(0, params.offsetSec ?? 0);
  const remainingDuration = Math.max(0.2, totalDurationSec - offsetSec);

  const audioContext = externalAudioContext ?? new AudioContext();
  if (audioContext.state === 'suspended') {
    await audioContext.resume().catch(() => {});
  }

  const streamDest = recordToStream ? audioContext.createMediaStreamDestination() : null;
  const target: AudioNode = streamDest ?? audioContext.destination;
  const startAt = audioContext.currentTime + 0.03;
  const noiseBuffer = createNoiseBuffer(audioContext, 0.55);

  // Master compressor + gentle makeup gain for balanced, loud, click-free mobile playback
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, startAt);
  compressor.knee.setValueAtTime(24, startAt);
  compressor.ratio.setValueAtTime(3.5, startAt);
  compressor.attack.setValueAtTime(0.005, startAt);
  compressor.release.setValueAtTime(0.16, startAt);

  const masterOut = audioContext.createGain();
  masterOut.gain.setValueAtTime(1.12, startAt);
  compressor.connect(masterOut);
  masterOut.connect(target);

  // Real-time AnalyserNode for dynamic Canvas waveform visualizer
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 64;
  analyser.smoothingTimeConstant = 0.78;
  analyser.connect(compressor);

  // 1. Decode & schedule real English voiceover (per-scene exact sync OR legacy single buffer)
  let decodedVoice: AudioBuffer | null = null;
  const voiceSources: AudioBufferSourceNode[] = [];
  let hasAnyVoice = false;

  const voiceGain = audioContext.createGain();
  voiceGain.gain.setValueAtTime(config.voiceVolume, startAt);
  voiceGain.connect(analyser);

  const sceneDuckWindows: Array<{ start: number; end: number }> = [];
  const MICRO_FADE_SEC = 0.025; // 25ms micro fade-in/out eliminates clicks & pops

  if (sceneAudioBuffers && sceneAudioBuffers.some((b) => b && b.byteLength > 0)) {
    let cursor = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const rawBuf = sceneAudioBuffers[i];
      const sceneDur = scenes[i].durationSec;
      const sceneStart = cursor;
      const sceneEnd = cursor + sceneDur;

      if (rawBuf && rawBuf.byteLength > 0 && sceneEnd > offsetSec) {
        try {
          const decoded = await audioContext.decodeAudioData(rawBuf.slice(0));
          const realPlayedDur = decoded.duration / config.speed;
          const src = audioContext.createBufferSource();
          src.buffer = decoded;
          src.playbackRate.setValueAtTime(config.speed, startAt);

          const clipGain = audioContext.createGain();
          src.connect(clipGain);
          clipGain.connect(voiceGain);

          if (sceneStart >= offsetSec) {
            const when = startAt + (sceneStart - offsetSec);
            const clipEnd = when + realPlayedDur;
            const fade = Math.min(MICRO_FADE_SEC, realPlayedDur * 0.25);
            clipGain.gain.setValueAtTime(0.0001, when);
            clipGain.gain.linearRampToValueAtTime(1, when + fade);
            clipGain.gain.setValueAtTime(1, Math.max(when + fade, clipEnd - fade));
            clipGain.gain.linearRampToValueAtTime(0.0001, clipEnd);

            src.start(when, 0);
            sceneDuckWindows.push({
              start: when,
              end: clipEnd,
            });
          } else {
            const skipInScene = offsetSec - sceneStart;
            const bufOffset = skipInScene * config.speed;
            if (bufOffset >= 0 && bufOffset < decoded.duration - 0.02) {
              const remainDur = Math.max(0.05, realPlayedDur - skipInScene);
              const clipEnd = startAt + remainDur;
              const fade = Math.min(MICRO_FADE_SEC, remainDur * 0.25);
              clipGain.gain.setValueAtTime(0.0001, startAt);
              clipGain.gain.linearRampToValueAtTime(1, startAt + fade);
              clipGain.gain.setValueAtTime(1, Math.max(startAt + fade, clipEnd - fade));
              clipGain.gain.linearRampToValueAtTime(0.0001, clipEnd);

              src.start(startAt, bufOffset);
              sceneDuckWindows.push({
                start: startAt,
                end: clipEnd,
              });
            }
          }
          voiceSources.push(src);
          hasAnyVoice = true;
        } catch {
          // Skip malformed scene buffer safely
        }
      }
      cursor = sceneEnd;
    }
  } else if (voiceArrayBuffer && voiceArrayBuffer.byteLength > 0) {
    try {
      decodedVoice = await audioContext.decodeAudioData(voiceArrayBuffer.slice(0));
      const voiceSource = audioContext.createBufferSource();
      voiceSource.buffer = decodedVoice;
      voiceSource.playbackRate.setValueAtTime(config.speed, startAt);
      voiceSource.connect(voiceGain);

      const bufferOffset = Math.min(decodedVoice.duration - 0.02, offsetSec * config.speed);
      if (bufferOffset >= 0 && bufferOffset < decodedVoice.duration) {
        voiceSource.start(startAt, bufferOffset);
      }
      voiceSources.push(voiceSource);
      hasAnyVoice = true;
    } catch {
      decodedVoice = null;
    }
  }

  // 2. Schedule synthesized royalty-free music bed with Automatic Audio Ducking
  const musicGain = audioContext.createGain();
  const baseMusicLevel = Math.max(0, Math.min(0.65, config.musicVolume * 0.45));
  musicGain.connect(hasAnyVoice ? compressor : analyser);

  if (config.mood !== 'voice_only' && baseMusicLevel > 0.001) {
    if (sceneDuckWindows.length > 0) {
      const unducked = Math.max(0.0001, baseMusicLevel);
      const ducked = Math.max(0.0001, baseMusicLevel * 0.24);
      musicGain.gain.setValueAtTime(unducked, startAt);
      for (const win of sceneDuckWindows) {
        musicGain.gain.setTargetAtTime(ducked, Math.max(startAt, win.start - 0.04), 0.05);
        musicGain.gain.setTargetAtTime(unducked, Math.max(startAt, win.end - 0.02), 0.14);
      }
    } else {
      applyAutoDucking(
        audioContext,
        musicGain,
        startAt,
        remainingDuration,
        baseMusicLevel,
        decodedVoice,
        config.speed,
        offsetSec
      );
    }

    scheduleMusicBed(
      audioContext,
      musicGain,
      config.mood,
      startAt,
      remainingDuration,
      noiseBuffer
    );
  }

  // 3. Schedule crisp Whoosh, subtle Pop SFX & 180ms opening Hook Chord
  const sfxVolNorm = Math.max(0, Math.min(1, config.sfxVolume ?? 0.75));
  if (config.sfxEnabled && sfxVolNorm > 0.005) {
    const sfxGain = audioContext.createGain();
    sfxGain.gain.setValueAtTime(sfxVolNorm * 1.1, startAt);
    sfxGain.connect(compressor);

    let cursor = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const scaledDur = scenes[i].durationSec;
      const cutTime = cursor;
      if (cutTime >= offsetSec - 0.05 && cutTime < totalDurationSec) {
        const when = startAt + Math.max(0, cutTime - offsetSec);
        scheduleWhoosh(audioContext, sfxGain, when, noiseBuffer, i === 0 ? 0.24 : 0.17);
        schedulePop(audioContext, sfxGain, when + 0.04, i === 0 ? 0.2 : 0.13);
        if (i === 0) {
          scheduleHookChord(audioContext, sfxGain, when, 0.14);
        }
      }
      cursor += scaledDur;
    }
  }

  const stop = () => {
    for (const src of voiceSources) {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
    }
    if (audioContext.state !== 'closed') {
      void audioContext.close().catch(() => {});
    }
  };

  return {
    stop,
    audioContext,
    mediaStream: streamDest ? streamDest.stream : null,
    analyser,
    durationSec: remainingDuration,
  };
}

/**
 * Scales a video's scene durations and word timings proportionally to the selected narration speed.
 */
export function scaleDurationForSpeed(baseDurationSec: number, speed: NarrationSpeed): number {
  return Number((baseDurationSec / speed).toFixed(2));
}
