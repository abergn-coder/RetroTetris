import type { ScreenMode } from '../game/types';

export interface KeyboardCallbacks {
  getMode: () => ScreenMode;
  onStart: () => void;
  onTogglePause: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleGhost: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onInitialsKey: (key: string) => void;
}

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  ' ',
]);

export function attachKeyboardListeners(callbacks: KeyboardCallbacks): () => void {
  const handleKeyDown = (event: KeyboardEvent): void => {
    const key = event.key;
    const mode = callbacks.getMode();

    if (PREVENT_DEFAULT_KEYS.has(key)) {
      event.preventDefault();
    }

    if (mode === 'initials') {
      if (key === 'Backspace' || key === ' ') {
        event.preventDefault();
      }
      callbacks.onInitialsKey(key);
      return;
    }

    if (key === 'Enter') {
      if (mode === 'start' || mode === 'gameover') {
        callbacks.onStart();
      }
      return;
    }

    if (key === 'Escape' || key === 'p' || key === 'P') {
      callbacks.onTogglePause();
      return;
    }

    if (key === 'm' || key === 'M') {
      callbacks.onToggleMusic();
      return;
    }

    if (key === 's' || key === 'S') {
      callbacks.onToggleSfx();
      return;
    }

    if (key === 'g' || key === 'G') {
      callbacks.onToggleGhost();
      return;
    }

    if (mode !== 'playing') return;

    switch (key) {
      case 'ArrowLeft':
        callbacks.onMoveLeft();
        break;
      case 'ArrowRight':
        callbacks.onMoveRight();
        break;
      case 'ArrowDown':
        callbacks.onSoftDrop();
        break;
      case 'ArrowUp':
        callbacks.onRotate();
        break;
      case ' ':
        callbacks.onHardDrop();
        break;
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}
