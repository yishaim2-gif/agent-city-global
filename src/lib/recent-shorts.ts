import type { OneClickShortData } from '@/lib/one-click-short';
import type { CaptionStyleId } from '@/lib/short-canvas-renderer';
import type { MusicMoodId, NarrationSpeed } from '@/lib/studio-audio-mixer';

export interface SavedShortEntry {
  id: string;
  savedAt: string;
  shortData: OneClickShortData;
  voice: 'deep' | 'energetic' | 'british' | 'calm' | 'christopher' | 'jenny' | 'guy' | 'aria';
  captionStyle: CaptionStyleId;
  musicMood: MusicMoodId;
  narrationSpeed: NarrationSpeed;
  musicVolume: number;
  voiceVolume: number;
  sfxEnabled: boolean;
}

const STORAGE_KEY = 'agent_city_recent_shorts_v1';
const MAX_ENTRIES = 20;

export function loadRecentShorts(): SavedShortEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedShortEntry[];
  } catch {
    return [];
  }
}

export function saveRecentShorts(entries: SavedShortEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_ENTRIES))
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function upsertRecentShort(
  entries: SavedShortEntry[],
  entry: SavedShortEntry
): SavedShortEntry[] {
  const withoutSame = entries.filter((e) => e.id !== entry.id);
  const next = [entry, ...withoutSame].slice(0, MAX_ENTRIES);
  saveRecentShorts(next);
  return next;
}

export function deleteRecentShort(
  entries: SavedShortEntry[],
  id: string
): SavedShortEntry[] {
  const next = entries.filter((e) => e.id !== id);
  saveRecentShorts(next);
  return next;
}
