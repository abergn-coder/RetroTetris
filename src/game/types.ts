export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type Matrix = number[][];

export interface Piece {
  type: PieceType;
  shape: Matrix;
  color: string;
  x: number;
  y: number;
}

export type Board = (string | null)[][];

export type ScreenMode = 'start' | 'playing' | 'paused' | 'initials' | 'gameover';

export type GameEvent =
  | 'move'
  | 'rotate'
  | 'lock'
  | 'clear'
  | 'tetris'
  | 'levelup'
  | 'gameover';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
}

export interface EngineCallbacks {
  onEvent?: (event: GameEvent) => void;
  onStatsChange?: () => void;
  onGameOver?: (score: number, level: number) => void;
}
