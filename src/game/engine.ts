import { cloneMatrix, createBag, rotateMatrixCW, TETROMINOS } from './tetrominos';
import type { Board, EngineCallbacks, GameEvent, Matrix, Piece, PieceType } from './types';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;
export const LINES_PER_LEVEL = 10;
export const LOCK_DELAY_MS = 350;
export const MAX_LOCK_RESETS = 15;
export const LINE_CLEAR_BLINK_MS = 240;
export const MAX_DELTA_MS = 100;

export const POINTS_TABLE: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

const WALL_KICKS: readonly (readonly [number, number])[] = [
  [0, 0], // standard
  [-1, 0], // left 1
  [1, 0], // right 1
  [0, -1], // up 1
  [-2, 0], // left 2 (for I-piece)
  [2, 0], // right 2 (for I-piece)
  [0, -2], // up 2
];

export function getDropInterval(level: number): number {
  return Math.max(80, 800 - level * 75);
}

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () => Array<string | null>(BOARD_COLS).fill(null));
}

export class TetrisEngine {
  board: Board = createEmptyBoard();
  score = 0;
  level = 0;
  linesInLevel = 0;
  totalLinesCleared = 0;
  gameOver = false;

  activePiece: Piece | null = null;
  nextPiece: Piece | null = null;
  lineClearingRows: number[] = [];
  lineClearTimer = 0;

  dropCounter = 0;
  lockTimer = 0;
  lockResets = 0;

  private pieceBag: PieceType[] = [];
  private readonly rng: () => number;
  private readonly callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks = {}, rng: () => number = Math.random) {
    this.callbacks = callbacks;
    this.rng = rng;
  }

  private emit(event: GameEvent): void {
    this.callbacks.onEvent?.(event);
  }

  private notifyStats(): void {
    this.callbacks.onStatsChange?.();
  }

  private drawFromBag(): Piece {
    if (this.pieceBag.length === 0) {
      this.pieceBag = createBag(this.rng);
    }
    const type = this.pieceBag.pop()!;
    const def = TETROMINOS[type];
    const width = def.shape[0]?.length ?? 0;
    return {
      type,
      shape: cloneMatrix(def.shape),
      color: def.color,
      x: Math.floor((BOARD_COLS - width) / 2),
      y: type === 'I' ? -1 : 0,
    };
  }

  reset(): void {
    this.board = createEmptyBoard();
    this.score = 0;
    this.level = 0;
    this.linesInLevel = 0;
    this.totalLinesCleared = 0;
    this.gameOver = false;
    this.lineClearingRows = [];
    this.lineClearTimer = 0;
    this.dropCounter = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.pieceBag = [];

    this.activePiece = this.drawFromBag();
    this.nextPiece = this.drawFromBag();
    this.notifyStats();
  }

  getDropInterval(): number {
    return getDropInterval(this.level);
  }

  isValidMove(targetX: number, targetY: number, shape: Matrix): boolean {
    for (let r = 0; r < shape.length; r++) {
      const row = shape[r]!;
      for (let c = 0; c < row.length; c++) {
        if (!row[c]) continue;
        const boardX = targetX + c;
        const boardY = targetY + r;

        if (boardX < 0 || boardX >= BOARD_COLS || boardY >= BOARD_ROWS) {
          return false;
        }
        if (boardY >= 0 && this.board[boardY]![boardX] !== null) {
          return false;
        }
      }
    }
    return true;
  }

  isGrounded(): boolean {
    if (!this.activePiece) return false;
    return !this.isValidMove(this.activePiece.x, this.activePiece.y + 1, this.activePiece.shape);
  }

  getGhostY(): number | null {
    if (!this.activePiece) return null;
    let y = this.activePiece.y;
    while (this.isValidMove(this.activePiece.x, y + 1, this.activePiece.shape)) {
      y++;
    }
    return y;
  }

  private resetLockDelayIfGrounded(): void {
    if (this.lockTimer > 0 && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private canAct(): boolean {
    return !this.gameOver && this.activePiece !== null && this.lineClearingRows.length === 0;
  }

  move(dir: -1 | 1): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    const nextX = this.activePiece.x + dir;
    if (!this.isValidMove(nextX, this.activePiece.y, this.activePiece.shape)) {
      return false;
    }
    this.activePiece.x = nextX;
    this.resetLockDelayIfGrounded();
    this.emit('move');
    return true;
  }

  rotate(): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    if (this.activePiece.type === 'O') return false;

    const rotated = rotateMatrixCW(this.activePiece.shape);
    for (const [dx, dy] of WALL_KICKS) {
      const nextX = this.activePiece.x + dx;
      const nextY = this.activePiece.y + dy;
      if (this.isValidMove(nextX, nextY, rotated)) {
        this.activePiece.x = nextX;
        this.activePiece.y = nextY;
        this.activePiece.shape = rotated;
        this.resetLockDelayIfGrounded();
        this.emit('rotate');
        return true;
      }
    }
    return false;
  }

  /** Automatic gravity step — awards 0 points and enters lock delay when grounded. */
  stepGravity(): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    if (this.isValidMove(this.activePiece.x, this.activePiece.y + 1, this.activePiece.shape)) {
      this.activePiece.y++;
      this.lockTimer = 0;
      return true;
    }
    return false;
  }

  /** Player-initiated soft drop — awards +1 point per cell moved down. */
  softDrop(): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    if (this.isValidMove(this.activePiece.x, this.activePiece.y + 1, this.activePiece.shape)) {
      this.activePiece.y++;
      this.score += 1;
      this.dropCounter = 0;
      this.lockTimer = 0;
      this.notifyStats();
      return true;
    }
    this.lockPiece();
    return false;
  }

  /** Instant drop to ghost position — awards +2 points per cell and emits 'lock' once. */
  hardDrop(): number {
    if (!this.canAct() || !this.activePiece) return 0;
    const targetY = this.getGhostY();
    if (targetY === null) return 0;
    const dropDist = targetY - this.activePiece.y;
    this.activePiece.y = targetY;

    if (dropDist > 0) {
      this.score += dropDist * 2;
      this.notifyStats();
    }

    this.lockPiece();
    return dropDist;
  }

  update(rawDeltaMs: number): void {
    if (this.gameOver) return;
    const dt = Math.min(Math.max(rawDeltaMs, 0), MAX_DELTA_MS);

    if (this.lineClearingRows.length > 0) {
      this.lineClearTimer -= dt;
      if (this.lineClearTimer <= 0) {
        this.performClear();
      }
      return;
    }

    if (!this.activePiece) return;

    if (this.isGrounded()) {
      this.dropCounter = 0;
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) {
        this.lockPiece();
      }
    } else {
      this.lockTimer = 0;
      this.dropCounter += dt;
      const interval = this.getDropInterval();
      if (this.dropCounter >= interval) {
        this.stepGravity();
        this.dropCounter -= interval;
      }
    }
  }

  private lockPiece(): void {
    if (!this.activePiece) return;

    let lockedAboveTop = false;
    const { shape, color, x, y } = this.activePiece;

    for (let r = 0; r < shape.length; r++) {
      const row = shape[r]!;
      for (let c = 0; c < row.length; c++) {
        if (!row[c]) continue;
        const boardY = y + r;
        const boardX = x + c;
        if (boardY < 0) {
          lockedAboveTop = true;
        } else {
          this.board[boardY]![boardX] = color;
        }
      }
    }

    this.lockTimer = 0;
    this.lockResets = 0;
    this.dropCounter = 0;

    if (lockedAboveTop) {
      this.triggerGameOver();
      return;
    }

    this.emit('lock');
    this.checkLineClears();

    if (this.lineClearingRows.length === 0) {
      this.spawnNext();
    }
  }

  private spawnNext(): void {
    this.activePiece = this.nextPiece ?? this.drawFromBag();
    this.nextPiece = this.drawFromBag();
    this.lockTimer = 0;
    this.lockResets = 0;
    this.dropCounter = 0;

    if (!this.isValidMove(this.activePiece.x, this.activePiece.y, this.activePiece.shape)) {
      this.triggerGameOver();
    }
  }

  private checkLineClears(): void {
    this.lineClearingRows = [];
    for (let r = BOARD_ROWS - 1; r >= 0; r--) {
      const isFull = this.board[r]!.every((cell) => cell !== null);
      if (isFull) {
        this.lineClearingRows.push(r);
      }
    }

    if (this.lineClearingRows.length > 0) {
      this.lineClearTimer = LINE_CLEAR_BLINK_MS;
      this.emit(this.lineClearingRows.length === 4 ? 'tetris' : 'clear');
    }
  }

  private performClear(): void {
    const sorted = [...this.lineClearingRows].sort((a, b) => a - b);
    for (const r of sorted) {
      this.board.splice(r, 1);
      this.board.unshift(Array<string | null>(BOARD_COLS).fill(null));
    }

    const numLines = sorted.length;
    const basePoints = POINTS_TABLE[numLines] ?? 0;
    this.score += basePoints * (this.level + 1);

    this.totalLinesCleared += numLines;
    this.linesInLevel += numLines;

    if (this.linesInLevel >= LINES_PER_LEVEL) {
      this.level += Math.floor(this.linesInLevel / LINES_PER_LEVEL);
      this.linesInLevel %= LINES_PER_LEVEL;
      this.emit('levelup');
    }

    this.lineClearingRows = [];
    this.lineClearTimer = 0;
    this.notifyStats();
    this.spawnNext();
  }

  private triggerGameOver(): void {
    this.gameOver = true;
    this.emit('gameover');
    this.callbacks.onGameOver?.(this.score, this.level);
  }
}
