import { BOARD_COLS, BOARD_ROWS, type TetrisEngine } from '../game/engine';

export const BLOCK_SIZE = 30;
export const PREVIEW_BLOCK_SIZE = 20;

export class CanvasRenderer {
  private readonly boardCanvas: HTMLCanvasElement;
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly nextCanvas: HTMLCanvasElement;
  private readonly nextCtx: CanvasRenderingContext2D;
  ghostEnabled = true;

  constructor(boardCanvas: HTMLCanvasElement, nextCanvas: HTMLCanvasElement) {
    const boardCtx = boardCanvas.getContext('2d');
    const nextCtx = nextCanvas.getContext('2d');
    if (!boardCtx || !nextCtx) {
      throw new Error('Could not initialize Canvas 2D contexts');
    }
    this.boardCanvas = boardCanvas;
    this.boardCtx = boardCtx;
    this.nextCanvas = nextCanvas;
    this.nextCtx = nextCtx;
  }

  private drawBlock(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    colorCode: string,
    size: number,
  ): void {
    const px = x * size;
    const py = y * size;
    const bevel = Math.max(2, Math.round(size / 8));

    // Base fill
    context.fillStyle = colorCode;
    context.fillRect(px, py, size, size);

    // Highlight bevel (top & left)
    context.fillStyle = 'rgba(255, 255, 255, 0.42)';
    context.beginPath();
    context.moveTo(px, py);
    context.lineTo(px + size, py);
    context.lineTo(px + size - bevel, py + bevel);
    context.lineTo(px + bevel, py + bevel);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(px, py);
    context.lineTo(px + bevel, py + bevel);
    context.lineTo(px + bevel, py + size - bevel);
    context.lineTo(px, py + size);
    context.closePath();
    context.fill();

    // Shadow bevel (bottom & right)
    context.fillStyle = 'rgba(0, 0, 0, 0.48)';
    context.beginPath();
    context.moveTo(px, py + size);
    context.lineTo(px + bevel, py + size - bevel);
    context.lineTo(px + size - bevel, py + size - bevel);
    context.lineTo(px + size, py + size);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(px + size, py);
    context.lineTo(px + size - bevel, py + bevel);
    context.lineTo(px + size - bevel, py + size - bevel);
    context.lineTo(px + size, py + size);
    context.closePath();
    context.fill();

    // Crisp outer border
    context.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    context.lineWidth = 1;
    context.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  }

  private drawGhostBlock(x: number, y: number, colorCode: string): void {
    const px = x * BLOCK_SIZE;
    const py = y * BLOCK_SIZE;
    const ctx = this.boardCtx;

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = colorCode;
    ctx.fillRect(px + 2, py + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);

    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = colorCode;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(px + 2, py + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
    ctx.restore();
  }

  drawBoardGrid(): void {
    const ctx = this.boardCtx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
    ctx.lineWidth = 0.5;
    for (let c = 0; c < BOARD_COLS; c++) {
      for (let r = 0; r < BOARD_ROWS; r++) {
        ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
      }
    }
  }

  drawPreviewGrid(): void {
    const ctx = this.nextCtx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 0.5;
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        ctx.strokeRect(
          c * PREVIEW_BLOCK_SIZE,
          r * PREVIEW_BLOCK_SIZE,
          PREVIEW_BLOCK_SIZE,
          PREVIEW_BLOCK_SIZE,
        );
      }
    }
  }

  render(engine: TetrisEngine): void {
    this.drawBoardGrid();

    // Locked blocks & line-clear blink animation
    const blinkWhite = Math.floor(engine.lineClearTimer / 60) % 2 === 0;
    for (let r = 0; r < BOARD_ROWS; r++) {
      const row = engine.board[r]!;
      const isClearing = engine.lineClearingRows.includes(r);
      for (let c = 0; c < BOARD_COLS; c++) {
        const cellColor = row[c];
        if (!cellColor) continue;
        const drawColor = isClearing && blinkWhite ? '#ffffff' : cellColor;
        this.drawBlock(this.boardCtx, c, r, drawColor, BLOCK_SIZE);
      }
    }

    // Ghost piece & active piece
    if (engine.activePiece && engine.lineClearingRows.length === 0) {
      const { shape, color, x, y } = engine.activePiece;

      if (this.ghostEnabled) {
        const ghostY = engine.getGhostY();
        if (ghostY !== null && ghostY > y) {
          for (let r = 0; r < shape.length; r++) {
            const row = shape[r]!;
            for (let c = 0; c < row.length; c++) {
              if (!row[c]) continue;
              const boardY = ghostY + r;
              if (boardY >= 0) {
                this.drawGhostBlock(x + c, boardY, color);
              }
            }
          }
        }
      }

      for (let r = 0; r < shape.length; r++) {
        const row = shape[r]!;
        for (let c = 0; c < row.length; c++) {
          if (!row[c]) continue;
          const boardY = y + r;
          if (boardY >= 0) {
            this.drawBlock(this.boardCtx, x + c, boardY, color, BLOCK_SIZE);
          }
        }
      }
    }

    this.drawPreview(engine);
  }

  private drawPreview(engine: TetrisEngine): void {
    this.drawPreviewGrid();

    const next = engine.nextPiece;
    if (!next) return;

    const rLen = next.shape.length;
    const cLen = next.shape[0]?.length ?? 0;
    const offsetX = (4 - cLen) / 2;
    const offsetY = (4 - rLen) / 2;

    for (let r = 0; r < rLen; r++) {
      const row = next.shape[r]!;
      for (let c = 0; c < row.length; c++) {
        if (row[c]) {
          this.drawBlock(this.nextCtx, c + offsetX, r + offsetY, next.color, PREVIEW_BLOCK_SIZE);
        }
      }
    }
  }
}
