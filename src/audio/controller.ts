export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

class BoutiqueAudioController {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  private adPaused = false;
  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.25,
    sfxVolume: 0.5,
  };
  private musicTimer: number | null = null;
  private noteStep = 0;
  private cleanupListeners: (() => void) | null = null;

  public init(): void {
    if (typeof window === 'undefined' || this.cleanupListeners) return;
    const handleVisibility = () => {
      if (document.hidden) {
        this.suspend();
      } else if (!this.adPaused && !this.settings.muted && this.unlocked) {
        this.resume();
      }
    };
    const handlePageHide = () => {
      this.suspend();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    this.cleanupListeners = () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = {
      muted: Boolean(next.muted),
      musicVolume: Math.max(0, Math.min(1, next.musicVolume)),
      sfxVolume: Math.max(0, Math.min(1, next.sfxVolume)),
    };
    if (this.settings.muted || this.settings.musicVolume <= 0.01) {
      this.stopMusicLoop();
    } else if (this.unlocked && !this.adPaused && !document.hidden) {
      this.startMusicLoop();
    }
  }

  public unlockFromGesture(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      if (!this.settings.muted && this.settings.musicVolume > 0.01 && !this.adPaused) {
        this.startMusicLoop();
      }
    } catch {
      // Autoplay or AudioContext blocked; fail silently without breaking gameplay
    }
  }

  public setAdPaused(paused: boolean): void {
    this.adPaused = paused;
    if (paused) {
      this.suspend();
    } else if (this.unlocked && !this.settings.muted && !document.hidden) {
      this.resume();
    }
  }

  private suspend(): void {
    this.stopMusicLoop();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.settings.muted && this.settings.musicVolume > 0.01) {
      this.startMusicLoop();
    }
  }

  private canPlaySfx(): boolean {
    return Boolean(
      this.ctx &&
        this.unlocked &&
        !this.settings.muted &&
        !this.adPaused &&
        this.settings.sfxVolume > 0.01 &&
        typeof document !== 'undefined' &&
        !document.hidden,
    );
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0): void {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimer !== null) return;
    // Gentle cozy pentatonic music-box pattern (C major / A minor warm chords)
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.unlocked || this.settings.muted || this.adPaused || document.hidden) {
        return;
      }
      if (this.ctx.state !== 'running') return;
      const freq = notes[this.noteStep % notes.length];
      this.noteStep += 1;
      const vol = this.settings.musicVolume * 0.045;
      this.playTone(freq, 0.55, 'sine', vol, 0);
    }, 850);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playArrival(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.14;
    this.playTone(587.33, 0.18, 'triangle', v, 0);
    this.playTone(880.0, 0.28, 'sine', v, 0.1);
  }

  public playSelect(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.11;
    this.playTone(440, 0.07, 'triangle', v, 0);
    this.playTone(660, 0.08, 'sine', v * 0.8, 0.03);
  }

  public playPaint(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.1;
    this.playTone(659.25, 0.09, 'sine', v, 0);
    this.playTone(783.99, 0.12, 'sine', v, 0.04);
  }

  public playFinish(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.12;
    this.playTone(523.25, 0.35, 'sine', v, 0);
    this.playTone(659.25, 0.35, 'sine', v, 0.08);
    this.playTone(783.99, 0.42, 'sine', v, 0.16);
    this.playTone(1046.5, 0.5, 'triangle', v * 0.8, 0.24);
  }

  public playDecor(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.12;
    this.playTone(392.0, 0.1, 'triangle', v, 0);
    this.playTone(523.25, 0.14, 'sine', v, 0.05);
  }

  public playPurchase(): void {
    this.unlockFromGesture();
    if (!this.canPlaySfx()) return;
    const v = this.settings.sfxVolume * 0.13;
    this.playTone(659.25, 0.12, 'sine', v, 0);
    this.playTone(987.77, 0.22, 'sine', v, 0.07);
  }
}

export const audioController = new BoutiqueAudioController();
