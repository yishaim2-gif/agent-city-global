import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface VoicePersonaConfig {
  voiceName: string;
  rate: string;
}

const VOICE_PERSONAS: Record<string, VoicePersonaConfig> = {
  // New Shorts creator personas
  deep: { voiceName: 'en-US-ChristopherNeural', rate: '+4%' },
  energetic: { voiceName: 'en-US-JennyNeural', rate: '+10%' },
  british: { voiceName: 'en-GB-RyanNeural', rate: '+2%' },
  calm: { voiceName: 'en-US-AriaNeural', rate: '+0%' },
  // Legacy keys for backward compatibility with saved Recent Shorts
  christopher: { voiceName: 'en-US-ChristopherNeural', rate: '+6%' },
  jenny: { voiceName: 'en-US-JennyNeural', rate: '+8%' },
  guy: { voiceName: 'en-US-GuyNeural', rate: '+5%' },
  aria: { voiceName: 'en-US-AriaNeural', rate: '+2%' },
};

async function synthesizeWithEdgeTts(
  text: string,
  voiceConfig: VoicePersonaConfig
): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(
    voiceConfig.voiceName,
    OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
  );
  const { audioStream } = tts.toStream(text, { rate: voiceConfig.rate });

  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function splitIntoTtsChunks(text: string, maxLen = 180): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  // Split by sentence boundaries while keeping punctuation
  const sentences = normalized.match(/[^.!?;:—]+[.!?;:—]*/g) ?? [normalized];
  const chunks: string[] = [];
  let current = '';

  const pushWordSafe = (segment: string) => {
    const words = segment.trim().split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      if (!line) {
        if (word.length > maxLen) {
          for (let i = 0; i < word.length; i += maxLen) {
            chunks.push(word.slice(i, i + maxLen));
          }
        } else {
          line = word;
        }
      } else if (line.length + 1 + word.length <= maxLen) {
        line = `${line} ${word}`;
      } else {
        chunks.push(line);
        line = word;
      }
    }
    if (line) chunks.push(line);
  };

  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;

    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushWordSafe(sentence);
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxLen) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeWithGoogleFallback(text: string): Promise<Buffer> {
  const chunks = splitIntoTtsChunks(text, 180);
  if (chunks.length === 0) {
    throw new Error('No text chunks to synthesize');
  }

  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
      chunk
    )}&tl=en&client=tw-ob`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) {
      throw new Error(`Fallback TTS failed with status ${res.status}`);
    }
    const arr = await res.arrayBuffer();
    if (arr.byteLength > 0) {
      buffers.push(Buffer.from(arr));
    }
  }

  if (buffers.length === 0) {
    throw new Error('Fallback TTS returned empty audio');
  }
  return Buffer.concat(buffers);
}

export async function POST(req: NextRequest) {
  let body: { text?: string; voice?: string };
  try {
    body = (await req.json()) as { text?: string; voice?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const text = body.text?.trim() ?? '';
  if (!text) {
    return NextResponse.json({ error: 'Missing text for TTS' }, { status: 400 });
  }

  const voiceKey = (body.voice ?? 'deep').toLowerCase();
  const voiceConfig = VOICE_PERSONAS[voiceKey] ?? VOICE_PERSONAS.deep;

  try {
    const audioBuffer = await synthesizeWithEdgeTts(text, voiceConfig);
    if (audioBuffer.length > 0) {
      return new NextResponse(new Uint8Array(audioBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
        },
      });
    }
  } catch {
    // Fall through to secondary free TTS fallback
  }

  try {
    const fallbackBuffer = await synthesizeWithGoogleFallback(text);
    return new NextResponse(new Uint8Array(fallbackBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'לא ניתן להפיק אודיו כרגע. נסו שוב בעוד מספר שניות.' },
      { status: 502 }
    );
  }
}
