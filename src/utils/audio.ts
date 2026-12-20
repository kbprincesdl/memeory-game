// Warm retro Web Audio API synthesizer for subtle laboratory sound effects.
// Zero external audio files required; unlocks automatically on first user gesture.

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (!this.enabled) return;
    this.getContext();
  }

  private playTone(
    freq: number,
    durationSec: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      attack?: number;
      delay?: number;
      pitchEnd?: number;
    } = {}
  ): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + (options.delay ?? 0);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const type = options.type ?? 'triangle';
      const peakGain = options.gain ?? 0.08;
      const attack = options.attack ?? 0.008;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (options.pitchEnd) {
        osc.frequency.exponentialRampToValueAtTime(options.pitchEnd, now + durationSec);
      }

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Safely ignore audio synthesis failures in restricted sandboxes
    }
  }

  /** Crisp subtle tactile click for buttons and toggles */
  public playButtonClick(): void {
    this.playTone(620, 0.045, { type: 'triangle', gain: 0.045, attack: 0.003, pitchEnd: 380 });
  }

  /** Retro countdown pip (higher pitch on GO / final step) */
  public playCountdownPip(isFinal = false): void {
    if (isFinal) {
      this.playTone(784, 0.16, { type: 'sine', gain: 0.09 });
      this.playTone(1046.5, 0.18, { type: 'triangle', gain: 0.05, delay: 0.03 });
    } else {
      this.playTone(440, 0.09, { type: 'sine', gain: 0.075 });
    }
  }

  /** Tactile slide-projector/tachistoscope chime as each word appears */
  public playWordAdvance(index: number, total: number): void {
    // Subtle musical lift for the first and final word so sequence boundaries feel crisp
    if (index === 0) {
      this.playTone(523.25, 0.13, { type: 'triangle', gain: 0.075 });
      this.playTone(659.25, 0.15, { type: 'sine', gain: 0.045, delay: 0.045 });
      return;
    }
    if (index === total - 1) {
      this.playTone(587.33, 0.14, { type: 'triangle', gain: 0.075 });
      this.playTone(880, 0.18, { type: 'sine', gain: 0.05, delay: 0.05 });
      return;
    }
    // Gentle low-fatigue mechanical relay click + warm sine ping
    this.playTone(392 + (index % 3) * 22, 0.075, { type: 'sine', gain: 0.055 });
    this.playTone(1480, 0.025, { type: 'triangle', gain: 0.02, attack: 0.002, pitchEnd: 620 });
  }

  /** Quiet soft wood-block tick with 1 second remaining */
  public playLastSecondTick(): void {
    this.playTone(280, 0.035, { type: 'triangle', gain: 0.032, attack: 0.002, pitchEnd: 190 });
  }

  /** Retro two-tone laboratory bell signaling end of word presentation */
  public playSequenceComplete(): void {
    this.playTone(659.25, 0.36, { type: 'sine', gain: 0.085, delay: 0 });
    this.playTone(987.77, 0.42, { type: 'sine', gain: 0.075, delay: 0.13 });
    this.playTone(1318.5, 0.5, { type: 'triangle', gain: 0.035, delay: 0.14 });
  }

  /** Typewriter key tap when entering a remembered word */
  public playKeyAdd(): void {
    this.playTone(720, 0.04, { type: 'triangle', gain: 0.048, attack: 0.002, pitchEnd: 460 });
  }

  /** Soft undo tap when removing a word chip */
  public playKeyRemove(): void {
    this.playTone(320, 0.05, { type: 'sine', gain: 0.04, pitchEnd: 210 });
  }

  /** Warm results cadence scaled to recall accuracy */
  public playResultsChord(accuracy: number): void {
    if (accuracy >= 65) {
      // Bright C-major laboratory chime
      this.playTone(523.25, 0.35, { type: 'sine', gain: 0.07, delay: 0 });
      this.playTone(659.25, 0.38, { type: 'sine', gain: 0.065, delay: 0.08 });
      this.playTone(783.99, 0.42, { type: 'sine', gain: 0.06, delay: 0.16 });
      this.playTone(1046.5, 0.55, { type: 'triangle', gain: 0.045, delay: 0.24 });
    } else if (accuracy >= 35) {
      // Balanced neutral fifth
      this.playTone(440, 0.32, { type: 'sine', gain: 0.065, delay: 0 });
      this.playTone(659.25, 0.42, { type: 'triangle', gain: 0.05, delay: 0.11 });
    } else {
      // Gentle encouraging double tone
      this.playTone(392, 0.28, { type: 'sine', gain: 0.06, delay: 0 });
      this.playTone(440, 0.35, { type: 'sine', gain: 0.05, delay: 0.12 });
    }
  }
}

export const soundFX = new RetroAudioEngine();
