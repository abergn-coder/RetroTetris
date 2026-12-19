import { describe, expect, it, vi } from 'vitest';
import {
  DAS_DELAY_MS,
  DAS_REPEAT_MS,
  GamepadController,
  type GamepadLike,
} from '../src/input/gamepad';
import type { ScreenMode } from '../src/game/types';

function makePad(axes: number[] = [0, 0], buttons: boolean[] = []): GamepadLike {
  return {
    axes,
    buttons: buttons.map((pressed) => ({ pressed })),
  };
}

function createHarness(initialMode: ScreenMode = 'playing') {
  let mode: ScreenMode = initialMode;
  let pads: (GamepadLike | null)[] = [];

  const callbacks = {
    getMode: () => mode,
    onStart: vi.fn(),
    onTogglePause: vi.fn(),
    onMoveLeft: vi.fn(),
    onMoveRight: vi.fn(),
    onRotate: vi.fn(),
    onSoftDrop: vi.fn(),
    onHardDrop: vi.fn(),
    onInitialsCycle: vi.fn(),
    onInitialsCursor: vi.fn(),
    onInitialsConfirmOrAdvance: vi.fn(),
    onConnectionChange: vi.fn(),
  };

  const controller = new GamepadController(callbacks, () => pads);

  return {
    controller,
    callbacks,
    setMode: (next: ScreenMode) => {
      mode = next;
    },
    setPads: (next: (GamepadLike | null)[]) => {
      pads = next;
    },
  };
}

describe('GamepadController', () => {
  it('scans all slots and uses first active controller (ignores null/idle slot 0)', () => {
    const h = createHarness('playing');
    h.setPads([null, makePad([0, 0]), makePad([0.9, 0])]);

    h.controller.poll(16);
    expect(h.callbacks.onMoveRight).toHaveBeenCalledTimes(1);
    expect(h.callbacks.onConnectionChange).toHaveBeenCalledWith(true, 2);
  });

  it('ignores axis drift within +/- 0.5 deadzone', () => {
    const h = createHarness('playing');
    h.setPads([makePad([0.49, -0.5])]);

    h.controller.poll(16);
    expect(h.callbacks.onMoveRight).not.toHaveBeenCalled();
    expect(h.callbacks.onMoveLeft).not.toHaveBeenCalled();
    expect(h.callbacks.onRotate).not.toHaveBeenCalled();
    expect(h.callbacks.onSoftDrop).not.toHaveBeenCalled();
  });

  it('enforces single-press for Fire button while held across multiple frames', () => {
    const h = createHarness('playing');
    h.setPads([makePad([0, 0], [true])]);

    h.controller.poll(16);
    h.controller.poll(16);
    h.controller.poll(16);
    expect(h.callbacks.onRotate).toHaveBeenCalledTimes(1);

    // Release and press again
    h.setPads([makePad([0, 0], [false])]);
    h.controller.poll(16);
    h.setPads([makePad([0, 0], [true])]);
    h.controller.poll(16);
    expect(h.callbacks.onRotate).toHaveBeenCalledTimes(2);
  });

  it('does not leak Fire start press into first-frame rotation', () => {
    const h = createHarness('start');
    h.callbacks.onStart.mockImplementation(() => {
      h.setMode('playing');
    });

    h.setPads([makePad([0, 0], [true])]);
    h.controller.poll(16);
    expect(h.callbacks.onStart).toHaveBeenCalledTimes(1);
    expect(h.callbacks.onRotate).not.toHaveBeenCalled();

    // Still holding Fire on next frame should NOT rotate either
    h.controller.poll(16);
    expect(h.callbacks.onRotate).not.toHaveBeenCalled();
  });

  it('routes joystick input in initials mode without restarting the game', () => {
    const h = createHarness('initials');

    h.setPads([makePad([0, -0.9], [false])]);
    h.controller.poll(16);
    expect(h.callbacks.onInitialsCycle).toHaveBeenCalledWith(-1);

    h.setPads([makePad([0.9, 0], [false])]);
    h.controller.poll(16);
    expect(h.callbacks.onInitialsCursor).toHaveBeenCalledWith(1);

    h.setPads([makePad([0, 0], [true])]);
    h.controller.poll(16);
    expect(h.callbacks.onInitialsConfirmOrAdvance).toHaveBeenCalledTimes(1);
    expect(h.callbacks.onStart).not.toHaveBeenCalled();
  });

  it('implements NES-style DAS (initial move, delay, repeat)', () => {
    const h = createHarness('playing');
    h.setPads([makePad([-0.9, 0])]);

    h.controller.poll(16);
    expect(h.callbacks.onMoveLeft).toHaveBeenCalledTimes(1);

    // Within 170ms delay: no repeat yet
    h.controller.poll(80);
    h.controller.poll(80);
    expect(h.callbacks.onMoveLeft).toHaveBeenCalledTimes(1);

    // Pass 170ms delay -> first repeat
    h.controller.poll(DAS_DELAY_MS - 150);
    expect(h.callbacks.onMoveLeft).toHaveBeenCalledTimes(2);

    // Next 60ms -> second repeat
    h.controller.poll(DAS_REPEAT_MS);
    expect(h.callbacks.onMoveLeft).toHaveBeenCalledTimes(3);
  });
});
