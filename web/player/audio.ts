/**
 * Beeps are synthesized with WebAudio (nothing to download or cache).
 * Browsers only allow audio after a user gesture, so `unlock()` must be called
 * from the Play button's click handler, never at module load.
 */
export class Cues {
  private ctx: AudioContext | null = null;
  muted = localStorage.getItem('ss.muted') === '1';

  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    void this.ctx?.resume();
    // iOS also needs a gesture to unlock speech; an empty utterance does it.
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    localStorage.setItem('ss.muted', m ? '1' : '0');
    if (m && 'speechSynthesis' in window) speechSynthesis.cancel();
  }

  private tone(freq: number, ms: number, at = 0, vol = 0.25, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.05);
  }

  /** T-3, T-2, T-1. */
  tick(): void {
    this.tone(660, 140, 0, 0.3, 'triangle');
  }
  /** Moving to the next card. */
  advance(): void {
    this.tone(880, 160, 0, 0.3);
    this.tone(1320, 220, 0.12, 0.25);
  }
  /** Timer hit zero but the deck waits for you (autoplay off). */
  timeUp(): void {
    this.tone(990, 300, 0, 0.3);
  }
  finish(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 260, i * 0.14, 0.28));
  }

  speak(text: string): void {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02;
    speechSynthesis.speak(u);
  }
}
