import type { LeaderboardEntry } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const LEADERBOARD_STORAGE_KEY = 'tetris_leaderboard';
export const MAX_LEADERBOARD_ENTRIES = 5;

export const INITIAL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';

export const DEFAULT_LEADERBOARD: readonly LeaderboardEntry[] = [
  { id: 'default-1', name: 'NES', score: 10000 },
  { id: 'default-2', name: 'ARK', score: 8000 },
  { id: 'default-3', name: 'TET', score: 6000 },
  { id: 'default-4', name: 'BOY', score: 4000 },
  { id: 'default-5', name: 'RET', score: 2000 },
];

function cloneDefaults(): LeaderboardEntry[] {
  return DEFAULT_LEADERBOARD.map((entry) => ({ ...entry }));
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isValidStoredEntry(value: unknown): value is { id?: unknown; name: string; score: number } {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === 'string' &&
    typeof candidate.score === 'number' &&
    Number.isFinite(candidate.score)
  );
}

let idCounter = 0;

function generateEntryId(): string {
  idCounter += 1;
  return `hs-${Date.now()}-${idCounter}`;
}

export function getLeaderboard(storage: StorageLike | null = getDefaultStorage()): LeaderboardEntry[] {
  if (!storage) return cloneDefaults();
  let raw: string | null = null;
  try {
    raw = storage.getItem(LEADERBOARD_STORAGE_KEY);
  } catch {
    return cloneDefaults();
  }
  if (!raw) return cloneDefaults();

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDefaults();
    const cleaned = parsed
      .filter(isValidStoredEntry)
      .map((entry, idx) => ({
        id: typeof entry.id === 'string' && entry.id.length > 0 ? entry.id : `legacy-${idx}`,
        name: entry.name.toUpperCase().slice(0, 3).padEnd(3, 'A'),
        score: entry.score,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_LEADERBOARD_ENTRIES);

    return cleaned.length > 0 ? cleaned : cloneDefaults();
  } catch {
    return cloneDefaults();
  }
}

export function qualifiesForLeaderboard(
  playerScore: number,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (playerScore <= 0) return false;
  const list = getLeaderboard(storage);
  if (list.length < MAX_LEADERBOARD_ENTRIES) return true;
  const lowest = list[list.length - 1];
  return lowest !== undefined && playerScore > lowest.score;
}

export function saveHighScore(
  playerName: string,
  playerScore: number,
  storage: StorageLike | null = getDefaultStorage(),
): LeaderboardEntry {
  const newEntry: LeaderboardEntry = {
    id: generateEntryId(),
    name: playerName.toUpperCase().slice(0, 3).padEnd(3, 'A'),
    score: playerScore,
  };

  const list = getLeaderboard(storage);
  list.push(newEntry);
  list.sort((a, b) => b.score - a.score);
  const trimmed = list.slice(0, MAX_LEADERBOARD_ENTRIES);

  if (storage) {
    try {
      storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }

  return newEntry;
}

export class InitialsController {
  chars: [string, string, string] = ['A', 'A', 'A'];
  cursorIndex: 0 | 1 | 2 = 0;

  reset(): void {
    this.chars = ['A', 'A', 'A'];
    this.cursorIndex = 0;
  }

  getValue(): string {
    return this.chars.join('');
  }

  /** Cycle current character through A–ZÅÄÖ (dir = -1 up/prev, +1 down/next). */
  cycleChar(dir: -1 | 1): void {
    const current = this.chars[this.cursorIndex];
    const idx = INITIAL_ALPHABET.indexOf(current);
    const safeIdx = idx === -1 ? 0 : idx;
    const nextIdx = (safeIdx + dir + INITIAL_ALPHABET.length) % INITIAL_ALPHABET.length;
    this.chars[this.cursorIndex] = INITIAL_ALPHABET[nextIdx]!;
  }

  moveCursor(dir: -1 | 1): void {
    const next = Math.min(2, Math.max(0, this.cursorIndex + dir));
    this.cursorIndex = next as 0 | 1 | 2;
  }

  setLetter(rawKey: string): boolean {
    if (rawKey.length !== 1) return false;
    const upper = rawKey.toUpperCase();
    if (!INITIAL_ALPHABET.includes(upper)) return false;
    this.chars[this.cursorIndex] = upper;
    if (this.cursorIndex < 2) {
      this.cursorIndex = (this.cursorIndex + 1) as 0 | 1 | 2;
    }
    return true;
  }

  backspace(): void {
    if (this.cursorIndex > 0) {
      this.chars[this.cursorIndex] = 'A';
      this.cursorIndex = (this.cursorIndex - 1) as 0 | 1 | 2;
    } else {
      this.chars[0] = 'A';
    }
  }

  /**
   * Joystick Fire action: advances cursor from 0→1→2; returns true when
   * confirmed on position 2 so the caller can save the score.
   */
  advanceOrConfirm(): boolean {
    if (this.cursorIndex < 2) {
      this.cursorIndex = (this.cursorIndex + 1) as 0 | 1 | 2;
      return false;
    }
    return true;
  }
}
