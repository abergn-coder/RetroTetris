import { describe, expect, it } from 'vitest';
import { BASS, BEAT_DURATION, MELODY } from '../src/audio/music-data';

describe('Korobeiniki music data', () => {
  it('uses 0.25s beat duration (50% faster than original 0.38s)', () => {
    expect(BEAT_DURATION).toBe(0.25);
  });

  it('keeps melody and bass strictly aligned at 64 beats each', () => {
    const melodyBeats = MELODY.reduce((sum, n) => sum + n.dur, 0);
    const bassBeats = BASS.reduce((sum, n) => sum + n.dur, 0);

    expect(melodyBeats).toBe(64);
    expect(bassBeats).toBe(64);
    expect(melodyBeats).toBe(bassBeats);
  });

  it('contains only valid positive durations and non-negative frequencies', () => {
    for (const note of [...MELODY, ...BASS]) {
      expect(note.dur).toBeGreaterThan(0);
      expect(note.freq).toBeGreaterThanOrEqual(0);
    }
  });
});
