import type { ScreenMode } from '../game/types';

export interface GamepadButtonLike {
  pressed: boolean;
}

export interface GamepadLike {
  id?: string;
  axes: readonly number[];
  buttons: readonly (GamepadButtonLike | undefined)[];
}

export interface GamepadState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  hardDrop: boolean;
  pause: boolean;
}

export interface GamepadCallbacks {
  getMode: () => ScreenMode;
  onStart: () => void;
  onTogglePause: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onInitialsCycle: (dir: -1 | 1) => void;
  onInitialsCursor: (dir: -1 | 1) => void;
  onInitialsConfirmOrAdvance: () => void;
  onConnectionChange?: (connected: boolean, padIndex: number) => void;
}

export const AXIS_THRESHOLD = 0.5;
export const DAS_DELAY_MS = 170;
export const DAS_REPEAT_MS = 60;
export const SOFT_DROP_REPEAT_MS = 60;
export const INITIALS_REPEAT_MS = 180;

const IDLE_STATE: GamepadState = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false,
  hardDrop: false,
  pause: false,
};

function defaultGetGamepads(): readonly (GamepadLike | null)[] {
  if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
    return navigator.getGamepads();
  }
  return [];
}

export class GamepadController {
  lastGpState: GamepadState = { ...IDLE_STATE };

  private dasDir: -1 | 0 | 1 = 0;
  private dasElapsed = 0;
  private dasRepeating = false;
  private softDropTimer = SOFT_DROP_REPEAT_MS;
  private initialsRepeatTimer = 0;
  private lastConnected = false;
  private lastPadIndex = -1;

  private readonly callbacks: GamepadCallbacks;
  private readonly getGamepads: () => readonly (GamepadLike | null)[];

  constructor(
    callbacks: GamepadCallbacks,
    getGamepads: () => readonly (GamepadLike | null)[] = defaultGetGamepads,
  ) {
    this.callbacks = callbacks;
    this.getGamepads = getGamepads;
  }

  poll(rawDtMs: number): void {
    const dt = Math.min(Math.max(rawDtMs, 0), 100);
    const pads = this.getGamepads();

    let anyConnected = false;
    let firstConnectedIndex = -1;
    let activeGp: GamepadLike | null = null;
    let activeIndex = -1;

    // Aggregate scan across all gamepad slots (supports dual USB DB9 adapters)
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      if (!gp) continue;
      if (!anyConnected) {
        anyConnected = true;
        firstConnectedIndex = i;
      }
      const hasAxis = gp.axes.some((axis) => Math.abs(axis) > AXIS_THRESHOLD);
      const hasButton = gp.buttons.some((btn) => Boolean(btn?.pressed));
      if (hasAxis || hasButton) {
        activeGp = gp;
        activeIndex = i;
        break;
      }
    }

    const reportedIndex = activeIndex !== -1 ? activeIndex : firstConnectedIndex;
    if (anyConnected !== this.lastConnected || (activeIndex !== -1 && activeIndex !== this.lastPadIndex)) {
      this.lastConnected = anyConnected;
      this.lastPadIndex = reportedIndex;
      this.callbacks.onConnectionChange?.(anyConnected, reportedIndex);
    }

    if (!activeGp) {
      this.resetInputTimers();
      this.lastGpState = { ...IDLE_STATE };
      return;
    }

    const axisX = activeGp.axes[0] ?? 0;
    const axisY = activeGp.axes[1] ?? 0;

    const gpState: GamepadState = {
      left: axisX < -AXIS_THRESHOLD || Boolean(activeGp.buttons[14]?.pressed),
      right: axisX > AXIS_THRESHOLD || Boolean(activeGp.buttons[15]?.pressed),
      up: axisY < -AXIS_THRESHOLD || Boolean(activeGp.buttons[12]?.pressed),
      down: axisY > AXIS_THRESHOLD || Boolean(activeGp.buttons[13]?.pressed),
      fire: Boolean(activeGp.buttons[0]?.pressed),
      hardDrop: Boolean(activeGp.buttons[1]?.pressed),
      pause: Boolean(activeGp.buttons[9]?.pressed),
    };

    const firePressed = gpState.fire && !this.lastGpState.fire;
    const upPressed = gpState.up && !this.lastGpState.up;
    const downPressed = gpState.down && !this.lastGpState.down;
    const leftPressed = gpState.left && !this.lastGpState.left;
    const rightPressed = gpState.right && !this.lastGpState.right;
    const hardDropPressed = gpState.hardDrop && !this.lastGpState.hardDrop;
    const pausePressed = gpState.pause && !this.lastGpState.pause;

    const mode = this.callbacks.getMode();

    // Always commit lastGpState before exiting so presses never leak across modes
    this.lastGpState = gpState;

    if (mode === 'start' || mode === 'gameover') {
      this.resetInputTimers();
      if (firePressed || pausePressed) {
        this.callbacks.onStart();
      }
      return;
    }

    if (mode === 'initials') {
      this.dasDir = 0;
      this.dasElapsed = 0;
      this.dasRepeating = false;
      this.softDropTimer = SOFT_DROP_REPEAT_MS;

      if (leftPressed) this.callbacks.onInitialsCursor(-1);
      if (rightPressed) this.callbacks.onInitialsCursor(1);
      if (firePressed) this.callbacks.onInitialsConfirmOrAdvance();

      if (upPressed) {
        this.callbacks.onInitialsCycle(-1);
        this.initialsRepeatTimer = 0;
      } else if (downPressed) {
        this.callbacks.onInitialsCycle(1);
        this.initialsRepeatTimer = 0;
      } else if (gpState.up || gpState.down) {
        this.initialsRepeatTimer += dt;
        if (this.initialsRepeatTimer >= INITIALS_REPEAT_MS) {
          this.initialsRepeatTimer = 0;
          this.callbacks.onInitialsCycle(gpState.up ? -1 : 1);
        }
      } else {
        this.initialsRepeatTimer = 0;
      }
      return;
    }

    if (mode === 'paused') {
      this.resetInputTimers();
      if (pausePressed || firePressed) {
        this.callbacks.onTogglePause();
      }
      return;
    }

    // Playing mode
    if (pausePressed) {
      this.resetInputTimers();
      this.callbacks.onTogglePause();
      return;
    }

    // NES-style DAS for horizontal movement (instant step on press, 170ms delay, 60ms repeat)
    const dir: -1 | 0 | 1 =
      gpState.left && !gpState.right ? -1 : gpState.right && !gpState.left ? 1 : 0;

    if (dir === 0) {
      this.dasDir = 0;
      this.dasElapsed = 0;
      this.dasRepeating = false;
    } else if (dir !== this.dasDir) {
      this.dasDir = dir;
      this.dasElapsed = 0;
      this.dasRepeating = false;
      if (dir === -1) this.callbacks.onMoveLeft();
      else this.callbacks.onMoveRight();
    } else {
      this.dasElapsed += dt;
      const threshold = this.dasRepeating ? DAS_REPEAT_MS : DAS_DELAY_MS;
      if (this.dasElapsed >= threshold) {
        this.dasElapsed -= threshold;
        this.dasRepeating = true;
        if (dir === -1) this.callbacks.onMoveLeft();
        else this.callbacks.onMoveRight();
      }
    }

    // Single-press rotation (Up or Action/Fire)
    if (upPressed || firePressed) {
      this.callbacks.onRotate();
    }

    // Single-press hard drop (secondary button for Stadia/modern controllers)
    if (hardDropPressed) {
      this.callbacks.onHardDrop();
      return;
    }

    // Throttled soft drop while holding Down
    if (gpState.down) {
      this.softDropTimer += dt;
      if (this.softDropTimer >= SOFT_DROP_REPEAT_MS) {
        this.callbacks.onSoftDrop();
        this.softDropTimer = 0;
      }
    } else {
      this.softDropTimer = SOFT_DROP_REPEAT_MS;
    }
  }

  private resetInputTimers(): void {
    this.dasDir = 0;
    this.dasElapsed = 0;
    this.dasRepeating = false;
    this.softDropTimer = SOFT_DROP_REPEAT_MS;
    this.initialsRepeatTimer = 0;
  }
}
