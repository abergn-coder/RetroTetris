export interface NoteEvent {
  freq: number;
  dur: number;
}

/** 0.25s per beat (~240 BPM, 50% faster than original 0.38s tempo). */
export const BEAT_DURATION = 0.25;

/**
 * Korobeiniki (Tetris Theme A) — Lead Melody
 * Part 1: 32 beats | Part 2: 32 beats | Total: 64 beats
 */
export const MELODY: readonly NoteEvent[] = [
  // Part 1 (Bar 1–8 = 32 beats)
  { freq: 659.25, dur: 2 }, // E5 (2)
  { freq: 493.88, dur: 1 }, // B4 (3)
  { freq: 523.25, dur: 1 }, // C5 (4)
  { freq: 587.33, dur: 2 }, // D5 (6)
  { freq: 523.25, dur: 1 }, // C5 (7)
  { freq: 493.88, dur: 1 }, // B4 (8)

  { freq: 440.0, dur: 2 }, // A4 (10)
  { freq: 440.0, dur: 1 }, // A4 (11)
  { freq: 523.25, dur: 1 }, // C5 (12)
  { freq: 659.25, dur: 2 }, // E5 (14)
  { freq: 587.33, dur: 1 }, // D5 (15)
  { freq: 523.25, dur: 1 }, // C5 (16)

  { freq: 493.88, dur: 3 }, // B4 (19)
  { freq: 523.25, dur: 1 }, // C5 (20)
  { freq: 587.33, dur: 2 }, // D5 (22)
  { freq: 659.25, dur: 2 }, // E5 (24)

  { freq: 523.25, dur: 2 }, // C5 (26)
  { freq: 440.0, dur: 2 }, // A4 (28)
  { freq: 440.0, dur: 4 }, // A4 (32)

  // Part 2 (Bar 9–16 = 32 beats)
  { freq: 587.33, dur: 3 }, // D5 (3)
  { freq: 698.46, dur: 1 }, // F5 (4)
  { freq: 880.0, dur: 2 }, // A5 (6)
  { freq: 783.99, dur: 1 }, // G5 (7)
  { freq: 698.46, dur: 1 }, // F5 (8)

  { freq: 659.25, dur: 3 }, // E5 (11)
  { freq: 523.25, dur: 1 }, // C5 (12)
  { freq: 659.25, dur: 2 }, // E5 (14)
  { freq: 587.33, dur: 1 }, // D5 (15)
  { freq: 523.25, dur: 1 }, // C5 (16)

  { freq: 493.88, dur: 2 }, // B4 (18)
  { freq: 493.88, dur: 1 }, // B4 (19)
  { freq: 523.25, dur: 1 }, // C5 (20)
  { freq: 587.33, dur: 2 }, // D5 (22)
  { freq: 659.25, dur: 2 }, // E5 (24)

  { freq: 523.25, dur: 2 }, // C5 (26)
  { freq: 440.0, dur: 2 }, // A4 (28)
  { freq: 440.0, dur: 4 }, // A4 (32)
];

/**
 * Korobeiniki Walking Bassline (harmonically aligned to MELODY)
 * Part 1: 32 beats | Part 2: 32 beats | Total: 64 beats
 */
export const BASS: readonly NoteEvent[] = [
  // Part 1 (Bar 1–8 = 32 beats): E–E–E–E | A–A–A–A | B–E–A–A | C–A–A–A
  { freq: 164.81, dur: 2 }, // E3
  { freq: 329.63, dur: 2 }, // E4
  { freq: 164.81, dur: 2 }, // E3
  { freq: 329.63, dur: 2 }, // E4

  { freq: 220.0, dur: 2 }, // A3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 220.0, dur: 2 }, // A3
  { freq: 164.81, dur: 2 }, // E3

  { freq: 246.94, dur: 2 }, // B3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 246.94, dur: 2 }, // B3
  { freq: 164.81, dur: 2 }, // E3

  { freq: 220.0, dur: 2 }, // A3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 220.0, dur: 4 }, // A3

  // Part 2 (Bar 9–16 = 32 beats): Dm | Am/C | E7 | Am
  { freq: 146.83, dur: 2 }, // D3
  { freq: 293.66, dur: 2 }, // D4
  { freq: 146.83, dur: 2 }, // D3
  { freq: 293.66, dur: 2 }, // D4

  { freq: 261.63, dur: 2 }, // C3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 220.0, dur: 2 }, // A3
  { freq: 164.81, dur: 2 }, // E3

  { freq: 246.94, dur: 2 }, // B3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 246.94, dur: 2 }, // B3
  { freq: 164.81, dur: 2 }, // E3

  { freq: 220.0, dur: 2 }, // A3
  { freq: 164.81, dur: 2 }, // E3
  { freq: 220.0, dur: 4 }, // A3
];
