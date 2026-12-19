import { describe, expect, it } from 'vitest';
import {
  BOARD_COLS,
  BOARD_ROWS,
  LINE_CLEAR_BLINK_MS,
  LOCK_DELAY_MS,
  TetrisEngine,
  getDropInterval,
} from '../src/game/engine';
import { cloneMatrix, TETROMINOS } from '../src/game/tetrominos';
import type { GameEvent } from '../src/game/types';

function createTestEngine() {
  const events: GameEvent[] = [];
  let gameOverScore: number | null = null;
  const engine = new TetrisEngine(
    {
      onEvent: (e) => events.push(e),
      onGameOver: (score) => {
        gameOverScore = score;
      },
    },
    () => 0.42,
  );
  engine.reset();
  return { engine, events, getGameOverScore: () => gameOverScore };
}

describe('TetrisEngine', () => {
  it('separates gravity (0 pts) from manual softDrop (+1 pt)', () => {
    const { engine } = createTestEngine();
    const startY = engine.activePiece!.y;

    expect(engine.stepGravity()).toBe(true);
    expect(engine.activePiece!.y).toBe(startY + 1);
    expect(engine.score).toBe(0);

    expect(engine.softDrop()).toBe(true);
    expect(engine.activePiece!.y).toBe(startY + 2);
    expect(engine.score).toBe(1);
  });

  it('hardDrop awards 2 pts per cell and emits lock exactly once', () => {
    const { engine, events } = createTestEngine();
    const ghostY = engine.getGhostY()!;
    const dist = ghostY - engine.activePiece!.y;

    const dropped = engine.hardDrop();
    expect(dropped).toBe(dist);
    expect(engine.score).toBe(dist * 2);
    expect(events.filter((e) => e === 'lock')).toHaveLength(1);
  });

  it('treats O-piece rotation as a no-op with no rotate event', () => {
    const { engine, events } = createTestEngine();
    engine.activePiece = {
      type: 'O',
      shape: cloneMatrix(TETROMINOS.O.shape),
      color: TETROMINOS.O.color,
      x: 4,
      y: 2,
    };

    expect(engine.rotate()).toBe(false);
    expect(events).not.toContain('rotate');
  });

  it('applies wall-kicks for I and T pieces at boundaries', () => {
    const { engine } = createTestEngine();

    // T-piece against left wall rotated vertically -> needs kick right
    engine.activePiece = {
      type: 'T',
      shape: [
        [0, 1, 0],
        [0, 1, 1],
        [0, 1, 0],
      ],
      color: TETROMINOS.T.color,
      x: -1,
      y: 5,
    };
    expect(engine.rotate()).toBe(true);
    expect(engine.activePiece.x).toBeGreaterThanOrEqual(0);

    // I-piece vertical at right wall -> needs -2 kick
    engine.activePiece = {
      type: 'I',
      shape: [
        [0, 0, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
      ],
      color: TETROMINOS.I.color,
      x: BOARD_COLS - 3,
      y: 5,
    };
    expect(engine.rotate()).toBe(true);
    expect(engine.isValidMove(engine.activePiece.x, engine.activePiece.y, engine.activePiece.shape)).toBe(true);
  });

  it('holds piece during lock delay and resets timer on horizontal shift', () => {
    const { engine, events } = createTestEngine();
    engine.activePiece = {
      type: 'T',
      shape: cloneMatrix(TETROMINOS.T.shape),
      color: TETROMINOS.T.color,
      x: 3,
      y: BOARD_ROWS - 2,
    };
    expect(engine.isGrounded()).toBe(true);

    // Accumulate 200ms (still below 350ms lock delay; clamp is 100ms/step)
    engine.update(100);
    engine.update(100);
    expect(events).not.toContain('lock');
    expect(engine.lockTimer).toBe(200);

    // Move resets lockTimer
    expect(engine.move(1)).toBe(true);
    expect(engine.lockTimer).toBe(0);
    expect(engine.lockResets).toBe(1);

    // Now let full lock delay pass without moving
    for (let elapsed = 0; elapsed < LOCK_DELAY_MS + 100; elapsed += 100) {
      engine.update(100);
    }
    expect(events.filter((e) => e === 'lock')).toHaveLength(1);
  });

  it('clears a Tetris (4 lines), scores 800 * (level + 1), and levels up at 10 lines', () => {
    const { engine, events } = createTestEngine();

    // Fill bottom 4 rows except column 0
    for (let r = BOARD_ROWS - 4; r < BOARD_ROWS; r++) {
      for (let c = 1; c < BOARD_COLS; c++) {
        engine.board[r]![c] = '#888888';
      }
    }

    // Drop vertical I-piece into column 0
    engine.activePiece = {
      type: 'I',
      shape: [
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
        [1, 0, 0, 0],
      ],
      color: TETROMINOS.I.color,
      x: 0,
      y: BOARD_ROWS - 4,
    };

    engine.hardDrop();
    expect(events).toContain('tetris');
    expect(engine.lineClearingRows).toHaveLength(4);

    // Finish blink animation
    for (let t = 0; t < LINE_CLEAR_BLINK_MS + 100; t += 100) {
      engine.update(100);
    }

    expect(engine.score).toBe(800);
    expect(engine.totalLinesCleared).toBe(4);
    expect(engine.level).toBe(0);

    // Now simulate being at 9 lines in level and clearing 1 more -> level 1
    engine.linesInLevel = 9;
    engine.score = 0;
    for (let c = 1; c < BOARD_COLS; c++) {
      engine.board[BOARD_ROWS - 1]![c] = '#888888';
    }
    engine.activePiece = {
      type: 'O',
      shape: [[1]],
      color: TETROMINOS.O.color,
      x: 0,
      y: BOARD_ROWS - 1,
    };
    engine.hardDrop();
    for (let t = 0; t < LINE_CLEAR_BLINK_MS + 100; t += 100) {
      engine.update(100);
    }

    expect(engine.level).toBe(1);
    expect(engine.linesInLevel).toBe(0);
    expect(events).toContain('levelup');
    expect(getDropInterval(1)).toBeLessThan(getDropInterval(0));
  });

  it('triggers gameover when spawning into occupied cells', () => {
    const { engine, events, getGameOverScore } = createTestEngine();
    // Block spawn zone (rows 0..1, cols 2..9) while placing an O-piece at bottom-left
    // so locking it does not clear any line before spawnNext() runs.
    for (let r = 0; r < 2; r++) {
      for (let c = 2; c < BOARD_COLS; c++) {
        engine.board[r]![c] = '#ff0000';
      }
    }
    engine.activePiece = {
      type: 'O',
      shape: cloneMatrix(TETROMINOS.O.shape),
      color: TETROMINOS.O.color,
      x: 0,
      y: BOARD_ROWS - 2,
    };
    engine.hardDrop();
    expect(engine.gameOver).toBe(true);
    expect(events).toContain('gameover');
    expect(getGameOverScore()).not.toBeNull();
  });
});
