import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LEADERBOARD,
  InitialsController,
  getLeaderboard,
  qualifiesForLeaderboard,
  saveHighScore,
  type StorageLike,
} from '../src/game/leaderboard';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('Leaderboard', () => {
  it('never mutates DEFAULT_LEADERBOARD when saving scores', () => {
    const storage = createMemoryStorage();
    const before = DEFAULT_LEADERBOARD.map((e) => ({ ...e }));

    saveHighScore('ABC', 99999, storage);
    expect(DEFAULT_LEADERBOARD).toEqual(before);
  });

  it('sorts and truncates to top 5 entries', () => {
    const storage = createMemoryStorage();
    saveHighScore('PRO', 15000, storage);
    const list = getLeaderboard(storage);

    expect(list).toHaveLength(5);
    expect(list[0]?.name).toBe('PRO');
    expect(list[0]?.score).toBe(15000);
    expect(list[4]?.score).toBe(4000);
  });

  it('rejects score 0 or scores below 5th place', () => {
    const storage = createMemoryStorage();
    expect(qualifiesForLeaderboard(0, storage)).toBe(false);
    expect(qualifiesForLeaderboard(1999, storage)).toBe(false);
    expect(qualifiesForLeaderboard(2000, storage)).toBe(false);
    expect(qualifiesForLeaderboard(2001, storage)).toBe(true);
  });

  it('assigns unique IDs so tied scores only highlight the newly saved entry', () => {
    const storage = createMemoryStorage();
    const saved = saveHighScore('NEW', 8000, storage);
    const list = getLeaderboard(storage);

    const highlighted = list.filter((e) => e.id === saved.id);
    expect(highlighted).toHaveLength(1);
    expect(highlighted[0]?.name).toBe('NEW');
  });
});

describe('InitialsController', () => {
  it('cycles through A–ZÅÄÖ including wrap-around', () => {
    const ic = new InitialsController();
    expect(ic.getValue()).toBe('AAA');

    ic.cycleChar(-1);
    expect(ic.chars[0]).toBe('Ö');

    ic.cycleChar(1);
    expect(ic.chars[0]).toBe('A');
  });

  it('supports keyboard typing, backspace, and joystick cursor/confirm flow', () => {
    const ic = new InitialsController();
    expect(ic.setLetter('å')).toBe(true);
    expect(ic.setLetter('b')).toBe(true);
    expect(ic.cursorIndex).toBe(2);

    ic.backspace();
    expect(ic.chars[2]).toBe('A');
    expect(ic.cursorIndex).toBe(1);

    expect(ic.advanceOrConfirm()).toBe(false);
    expect(ic.cursorIndex).toBe(2);
    expect(ic.advanceOrConfirm()).toBe(true);
  });
});
