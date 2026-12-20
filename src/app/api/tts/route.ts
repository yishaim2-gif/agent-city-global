import { NextRequest, NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const runtime = 'nodejs';

const ALLOWED_VOICES: Record<string, string> = {
  christopher: 'en-US-ChristopherNeural',
  jenny: 'en-US-JennyNeural',
  guy: 'en-US-GuyNeural',
  aria: 'en-US-AriaNeural',
};

async function synthesizeWithEdgeTts(text: string, voiceName: string): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, { rate: '+6%' });

  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function synthesizeWithGoogleFallback(text: string): Promise<Buffer> {
  const truncated = text.slice(0, 200);
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
    truncated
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
  return Buffer.from(arr);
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

  const voiceKey = (body.voice ?? 'christopher').toLowerCase();
  const voiceName = ALLOWED_VOICES[voiceKey] ?? ALLOWED_VOICES.christopher;

  try {
    const audioBuffer = await synthesizeWithEdgeTts(text, voiceName);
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
