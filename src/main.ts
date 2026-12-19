import './styles/main.css';
import { RetroAudio } from './audio/synth';
import { LINES_PER_LEVEL, TetrisEngine } from './game/engine';
import {
  InitialsController,
  getLeaderboard,
  qualifiesForLeaderboard,
  saveHighScore,
} from './game/leaderboard';
import type { ScreenMode } from './game/types';
import { GamepadController } from './input/gamepad';
import { attachKeyboardListeners } from './input/keyboard';
import { CanvasRenderer } from './render/canvas';

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required element #${id}`);
  }
  return el as T;
}

// DOM Elements
const viewportStage = requireEl<HTMLDivElement>('viewport-stage');
const cabinetEl = requireEl<HTMLDivElement>('cabinet');
const boardCanvas = requireEl<HTMLCanvasElement>('game-board');
const nextCanvas = requireEl<HTMLCanvasElement>('next-board');

const scoreVal = requireEl<HTMLDivElement>('score-val');
const levelVal = requireEl<HTMLDivElement>('level-val');
const linesVal = requireEl<HTMLDivElement>('lines-val');
const gamepadIndicator = requireEl<HTMLSpanElement>('gamepad-indicator');

const startScreen = requireEl<HTMLDivElement>('start-screen');
const gameoverScreen = requireEl<HTMLDivElement>('gameover-screen');
const gameoverScoreInfo = requireEl<HTMLDivElement>('gameover-score-info');
const pauseScreen = requireEl<HTMLDivElement>('pause-screen');
const pauseScoreInfo = requireEl<HTMLDivElement>('pause-score-info');
const initialsScreen = requireEl<HTMLDivElement>('leaderboard-input-screen');

const startLeaderboardList = requireEl<HTMLDivElement>('start-leaderboard-list');
const gameoverLeaderboardList = requireEl<HTMLDivElement>('gameover-leaderboard-list');

const charEls: readonly [HTMLSpanElement, HTMLSpanElement, HTMLSpanElement] = [
  requireEl<HTMLSpanElement>('char-1'),
  requireEl<HTMLSpanElement>('char-2'),
  requireEl<HTMLSpanElement>('char-3'),
];

const musicBtn = requireEl<HTMLButtonElement>('music-btn');
const sfxBtn = requireEl<HTMLButtonElement>('sfx-btn');
const ghostBtn = requireEl<HTMLButtonElement>('ghost-btn');
const muteBanner = requireEl<HTMLDivElement>('mute-banner');

// App State
let mode: ScreenMode = 'start';
let lastTime = 0;

const audio = new RetroAudio();
const renderer = new CanvasRenderer(boardCanvas, nextCanvas);
const initials = new InitialsController();

const engine = new TetrisEngine({
  onEvent: (event) => {
    audio.playSound(event);
  },
  onStatsChange: () => {
    updateStatsUI();
  },
  onGameOver: (finalScore, finalLevel) => {
    audio.stopMusic();
    if (qualifiesForLeaderboard(finalScore)) {
      startInitialsEntry();
    } else {
      showGameOverScreen(finalScore, finalLevel);
    }
  },
});

function setMode(next: ScreenMode): void {
  mode = next;
  startScreen.hidden = next !== 'start';
  initialsScreen.hidden = next !== 'initials';
  gameoverScreen.hidden = next !== 'gameover';
  pauseScreen.hidden = next !== 'paused';
}

function updateStatsUI(): void {
  scoreVal.textContent = String(engine.score).padStart(6, '0');
  levelVal.textContent = String(engine.level).padStart(2, '0');
  linesVal.textContent = `${String(engine.linesInLevel).padStart(2, '0')}/${LINES_PER_LEVEL}`;
}

function updateAudioUI(): void {
  const muted = audio.isMusicMuted();
  musicBtn.classList.toggle('enabled', !muted);
  musicBtn.setAttribute('aria-pressed', String(!muted));
  muteBanner.textContent = muted ? 'PRESS M TO UNMUTE MUSIC' : 'PRESS M TO MUTE MUSIC';
  muteBanner.classList.toggle('muted', muted);

  const sfxOn = audio.isSfxEnabled();
  sfxBtn.classList.toggle('enabled', sfxOn);
  sfxBtn.setAttribute('aria-pressed', String(sfxOn));
}

function updateGhostUI(): void {
  const on = renderer.ghostEnabled;
  ghostBtn.textContent = on ? 'GHOST: PÅ (G)' : 'GHOST: AV (G)';
  ghostBtn.classList.toggle('enabled', on);
}

function renderLeaderboardLists(highlightId?: string): void {
  const list = getLeaderboard();
  const renderInto = (container: HTMLElement): void => {
    container.replaceChildren();
    list.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'leaderboard-row';
      if (highlightId && entry.id === highlightId) {
        row.classList.add('highlight');
      }

      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${idx + 1}. ${entry.name}`;

      const scoreSpan = document.createElement('span');
      scoreSpan.textContent = String(entry.score);

      row.append(nameSpan, scoreSpan);
      container.appendChild(row);
    });
  };

  renderInto(startLeaderboardList);
  renderInto(gameoverLeaderboardList);
}

function updateInitialsUI(): void {
  for (let i = 0; i < 3; i++) {
    const el = charEls[i]!;
    el.textContent = initials.chars[i]!;
    el.classList.toggle('cursor-active', i === initials.cursorIndex);
  }
}

function startGame(): void {
  audio.initAudio();
  audio.stopMusic();
  audio.resetMusic();
  engine.reset();
  setMode('playing');
  audio.startMusic();
  lastTime = performance.now();
  renderer.render(engine);
}

function togglePause(): void {
  if (mode === 'playing') {
    setMode('paused');
    audio.stopMusic();
    pauseScoreInfo.textContent = `Resultat: ${engine.score}`;
  } else if (mode === 'paused') {
    setMode('playing');
    audio.startMusic();
    lastTime = performance.now();
  }
}

function startInitialsEntry(): void {
  initials.reset();
  updateInitialsUI();
  setMode('initials');
}

function showGameOverScreen(finalScore: number, finalLevel: number, highlightId?: string): void {
  gameoverScoreInfo.replaceChildren();
  const label = document.createTextNode('Ditt resultat: ');
  const value = document.createElement('span');
  value.className = 'score-accent';
  value.textContent = String(finalScore);
  const br = document.createElement('br');
  const lvlText = document.createTextNode(
    `Nivå: ${finalLevel} · Rader: ${engine.totalLinesCleared}`,
  );
  gameoverScoreInfo.append(label, value, br, lvlText);
  renderLeaderboardLists(highlightId);
  setMode('gameover');
}

function commitInitials(): void {
  const saved = saveHighScore(initials.getValue(), engine.score);
  audio.playSound('levelup');
  showGameOverScreen(engine.score, engine.level, saved.id);
}

function handleInitialsKey(key: string): void {
  if (key === 'Enter') {
    commitInitials();
  } else if (key === 'Backspace') {
    initials.backspace();
    updateInitialsUI();
    audio.playSound('move');
  } else if (key === 'ArrowLeft') {
    initials.moveCursor(-1);
    updateInitialsUI();
    audio.playSound('move');
  } else if (key === 'ArrowRight') {
    initials.moveCursor(1);
    updateInitialsUI();
    audio.playSound('move');
  } else if (key === 'ArrowUp') {
    initials.cycleChar(-1);
    updateInitialsUI();
    audio.playSound('move');
  } else if (key === 'ArrowDown') {
    initials.cycleChar(1);
    updateInitialsUI();
    audio.playSound('move');
  } else if (initials.setLetter(key)) {
    updateInitialsUI();
    audio.playSound('move');
  }
}

function toggleMusic(): void {
  audio.toggleMusic(mode === 'playing');
  updateAudioUI();
  musicBtn.blur();
}

function toggleSfx(): void {
  audio.toggleSfx();
  updateAudioUI();
  sfxBtn.blur();
}

function toggleGhost(): void {
  renderer.ghostEnabled = !renderer.ghostEnabled;
  updateGhostUI();
  ghostBtn.blur();
  if (mode === 'playing' || mode === 'paused') {
    renderer.render(engine);
  }
}

// Responsive Chromebook / laptop scaling
function updateCabinetScale(): void {
  const paddingX = 24;
  const paddingY = 24;
  const naturalWidth = Math.max(cabinetEl.offsetWidth, 644);
  const naturalHeight = Math.max(cabinetEl.offsetHeight + 34, 790);
  const scaleX = (window.innerWidth - paddingX) / naturalWidth;
  const scaleY = (window.innerHeight - paddingY) / naturalHeight;
  const scale = Math.min(1, Math.max(0.45, Math.min(scaleX, scaleY)));
  viewportStage.style.setProperty('--cabinet-scale', scale.toFixed(4));
}

// Button listeners
musicBtn.addEventListener('click', toggleMusic);
sfxBtn.addEventListener('click', toggleSfx);
ghostBtn.addEventListener('click', toggleGhost);
window.addEventListener('click', () => audio.initAudio(), { passive: true });
window.addEventListener('resize', updateCabinetScale);

// Auto-pause when switching tabs
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') {
    togglePause();
  }
});

// Keyboard & Gamepad wiring
attachKeyboardListeners({
  getMode: () => mode,
  onStart: startGame,
  onTogglePause: togglePause,
  onToggleMusic: toggleMusic,
  onToggleSfx: toggleSfx,
  onToggleGhost: toggleGhost,
  onMoveLeft: () => engine.move(-1),
  onMoveRight: () => engine.move(1),
  onRotate: () => engine.rotate(),
  onSoftDrop: () => engine.softDrop(),
  onHardDrop: () => engine.hardDrop(),
  onInitialsKey: handleInitialsKey,
});

const gamepad = new GamepadController({
  getMode: () => mode,
  onStart: startGame,
  onTogglePause: togglePause,
  onMoveLeft: () => engine.move(-1),
  onMoveRight: () => engine.move(1),
  onRotate: () => engine.rotate(),
  onSoftDrop: () => engine.softDrop(),
  onHardDrop: () => engine.hardDrop(),
  onInitialsCycle: (dir) => {
    initials.cycleChar(dir);
    updateInitialsUI();
    audio.playSound('move');
  },
  onInitialsCursor: (dir) => {
    initials.moveCursor(dir);
    updateInitialsUI();
    audio.playSound('move');
  },
  onInitialsConfirmOrAdvance: () => {
    if (initials.advanceOrConfirm()) {
      commitInitials();
    } else {
      updateInitialsUI();
      audio.playSound('move');
    }
  },
  onConnectionChange: (connected, padIndex) => {
    gamepadIndicator.textContent = connected
      ? `JOYSTICK: P${padIndex + 1}`
      : 'JOYSTICK: OFF';
    gamepadIndicator.classList.toggle('connected', connected);
  },
});

// Main animation loop (runs continuously to poll Gamepad API)
function loop(time: number): void {
  const deltaTime = lastTime === 0 ? 16 : time - lastTime;
  lastTime = time;

  gamepad.poll(deltaTime);

  if (mode === 'playing') {
    engine.update(deltaTime);
    renderer.render(engine);
  }

  requestAnimationFrame(loop);
}

// Initial boot
updateStatsUI();
updateAudioUI();
updateGhostUI();
renderLeaderboardLists();
renderer.drawBoardGrid();
renderer.drawPreviewGrid();
setMode('start');
updateCabinetScale();

lastTime = performance.now();
requestAnimationFrame(loop);
