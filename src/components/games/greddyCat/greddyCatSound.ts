/**
 * Minimal zero-dependency Web Audio API helper for Greddy Cat.
 * Never creates or plays audio before explicit user gesture and opt-in toggle.
 */
class GreddyCatSound {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private unlocked = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    if (!this.enabled) return;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    offset = 0,
  ): void {
    if (!this.enabled || !this.unlocked) return;
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.01, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public betPlaced(): void {
    this.playTone(640, 880, 0.065, 'triangle', 0.09);
  }

  public betRefunded(): void {
    this.playTone(460, 290, 0.085, 'sine', 0.075);
  }

  public rejected(): void {
    this.playTone(230, 175, 0.11, 'sawtooth', 0.045);
  }

  public tick(progress: number): void {
    const base = 740 - Math.max(0, Math.min(1, progress)) * 240;
    this.playTone(base, base * 0.78, 0.036, 'triangle', 0.06);
  }

  public urgentTick(secondsLeft: number): void {
    const pitch = secondsLeft <= 1 ? 1040 : secondsLeft === 2 ? 920 : 820;
    this.playTone(pitch, pitch * 1.12, 0.055, 'triangle', 0.075, 0);
    this.playTone(pitch * 0.72, pitch * 0.68, 0.05, 'sine', 0.045, 0.07);
  }

  public coinRain(count: number = 8): void {
    const safeCount = Math.max(3, Math.min(14, Math.floor(count)));
    for (let i = 0; i < safeCount; i++) {
      const pitch = 1180 + (i % 4) * 165 + i * 24;
      this.playTone(pitch, pitch * 1.16, 0.065, 'sine', 0.05, 0.14 + i * 0.055);
    }
  }

  public roundResult(won: boolean, isBigWin: boolean = false): void {
    if (won && isBigWin) {
      this.playTone(523, 523, 0.14, 'triangle', 0.11, 0);
      this.playTone(659, 659, 0.14, 'triangle', 0.11, 0.07);
      this.playTone(784, 784, 0.15, 'triangle', 0.12, 0.14);
      this.playTone(1047, 1047, 0.18, 'triangle', 0.12, 0.21);
      this.playTone(1319, 1319, 0.22, 'sine', 0.1, 0.29);
      this.playTone(1568, 1568, 0.34, 'sine', 0.095, 0.38);
    } else if (won) {
      this.playTone(523, 523, 0.13, 'triangle', 0.1, 0);
      this.playTone(659, 659, 0.13, 'triangle', 0.1, 0.07);
      this.playTone(784, 784, 0.18, 'triangle', 0.11, 0.14);
      this.playTone(1047, 1047, 0.24, 'sine', 0.08, 0.21);
    } else {
      this.playTone(340, 260, 0.14, 'sine', 0.055, 0);
    }
  }
}

export const greddyCatSound = new GreddyCatSound();
