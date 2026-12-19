import type { GameEvent } from '../game/types';
import { BASS, BEAT_DURATION, MELODY } from './music-data';

const LOOKAHEAD_SEC = 0.15;
const SCHEDULER_INTERVAL_MS = 60;
const RESYNC_DRIFT_SEC = 0.5;

export class RetroAudio {
  private audioCtx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicMuted = false;

  private melodyIndex = 0;
  private bassIndex = 0;
  private melodyTime = 0;
  private bassTime = 0;
  private musicTimerId: ReturnType<typeof setInterval> | null = null;

  isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  isMusicMuted(): boolean {
    return this.musicMuted;
  }

  initAudio(): void {
    if (typeof window === 'undefined') return;
    if (!this.audioCtx) {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxCtor) {
        this.audioCtx = new AudioCtxCtor();
      }
    }
    this.ensureResumed();
  }

  private ensureResumed(): void {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {
        // Browser may still block until next user gesture
      });
    }
  }

  resetMusic(): void {
    this.melodyIndex = 0;
    this.bassIndex = 0;
  }

  startMusic(): void {
    if (this.musicMuted) return;
    this.initAudio();
    if (!this.audioCtx) return;
    this.ensureResumed();

    if (this.musicTimerId !== null) return;

    this.melodyTime = this.audioCtx.currentTime + 0.05;
    this.bassTime = this.audioCtx.currentTime + 0.05;
    this.musicTimerId = setInterval(() => this.scheduleMusicTick(), SCHEDULER_INTERVAL_MS);
  }

  stopMusic(): void {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  toggleMusic(canPlayNow: boolean): boolean {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      this.stopMusic();
    } else if (canPlayNow) {
      this.startMusic();
    }
    return this.musicMuted;
  }

  toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) {
      this.playSound('move');
    }
    return this.sfxEnabled;
  }

  private scheduleMusicTick(): void {
    if (!this.audioCtx || this.musicMuted) return;
    if (this.audioCtx.state === 'suspended') return;

    const now = this.audioCtx.currentTime;

    // Prevent audio burst after background tab suspension
    if (this.melodyTime < now - RESYNC_DRIFT_SEC || this.bassTime < now - RESYNC_DRIFT_SEC) {
      this.melodyTime = now + 0.05;
      this.bassTime = now + 0.05;
    }

    while (this.melodyTime < now + LOOKAHEAD_SEC) {
      const note = MELODY[this.melodyIndex]!;
      const noteDur = note.dur * BEAT_DURATION;
      if (note.freq > 0) {
        this.playSynthNote(note.freq, this.melodyTime, noteDur - 0.03, 'square', 0.045);
      }
      this.melodyTime += noteDur;
      this.melodyIndex = (this.melodyIndex + 1) % MELODY.length;
    }

    while (this.bassTime < now + LOOKAHEAD_SEC) {
      const note = BASS[this.bassIndex]!;
      const noteDur = note.dur * BEAT_DURATION;
      if (note.freq > 0) {
        this.playSynthNote(note.freq, this.bassTime, noteDur - 0.02, 'triangle', 0.085);
      }
      this.bassTime += noteDur;
      this.bassIndex = (this.bassIndex + 1) % BASS.length;
    }
  }

  private playSynthNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (!this.audioCtx) return;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    const safeDuration = Math.max(0.03, duration);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.setValueAtTime(volume, startTime + safeDuration - 0.015);
    gain.gain.linearRampToValueAtTime(0, startTime + safeDuration);

    osc.start(startTime);
    osc.stop(startTime + safeDuration + 0.04);
  }

  playSound(type: GameEvent): void {
    if (!this.sfxEnabled) return;
    this.initAudio();
    if (!this.audioCtx) return;
    this.ensureResumed();

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    const now = this.audioCtx.currentTime;

    switch (type) {
      case 'move':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.04);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.04);
        osc.start(now);
        osc.stop(now + 0.045);
        break;
      case 'rotate':
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(330, now + 0.06);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.065);
        break;
      case 'lock':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.085);
        break;
      case 'clear':
        osc.type = 'square';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        osc.frequency.setValueAtTime(783.99, now + 0.12);
        osc.frequency.setValueAtTime(1046.5, now + 0.18);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.setValueAtTime(0.14, now + 0.18);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.29);
        break;
      case 'tetris': {
        const osc2 = this.audioCtx.createOscillator();
        const osc3 = this.audioCtx.createOscillator();
        osc2.connect(gain);
        osc3.connect(gain);

        osc.type = 'square';
        osc2.type = 'square';
        osc3.type = 'square';

        osc.frequency.setValueAtTime(523.25, now);
        osc2.frequency.setValueAtTime(659.25, now);
        osc3.frequency.setValueAtTime(783.99, now);

        osc.frequency.setValueAtTime(1046.5, now + 0.12);
        osc2.frequency.setValueAtTime(1318.51, now + 0.12);
        osc3.frequency.setValueAtTime(1567.98, now + 0.12);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.setValueAtTime(0.18, now + 0.25);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.45);

        osc.start(now);
        osc2.start(now);
        osc3.start(now);

        osc.stop(now + 0.46);
        osc2.stop(now + 0.46);
        osc3.stop(now + 0.46);
        break;
      }
      case 'gameover':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.linearRampToValueAtTime(28, now + 0.8);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.82);
        break;
      case 'levelup':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.2);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.setValueAtTime(0.16, now + 0.15);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
        break;
    }
  }
}
