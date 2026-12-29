import type { Step } from '../../shared/timeline';

export type Status = 'idle' | 'running' | 'paused' | 'finished';

export interface EngineEvents {
  /** A step became current. `auto` = the timer ran out (vs. the user pressing next/prev). */
  enter?(step: Step, index: number, auto: boolean): void;
  /** Crossed T-3, T-2 or T-1. */
  countdown?(n: number): void;
  /** Timer hit zero on a deck that waits for you (autoplay off). */
  timeUp?(): void;
  finish?(): void;
}

/**
 * Playback state machine, free of React and the DOM so it can be unit tested.
 * Time only moves through `tick(dt)`.
 *
 *   idle ──start──▶ running ⇄ paused
 *                      │ timer hits 0 (autoplay) or next
 *                      ▼
 *                 next step … ──past the end──▶ finished (or loopStart if loop)
 *
 * A loop wraps to the first step after the lead-in, and a timer's overshoot is
 * carried into the next step, so a looping deck (box breathing) stays evenly spaced.
 *
 * A step with duration null waits for the user. With autoplay off, a timed
 * step counts down, cues, and holds at 0:00 until the user advances.
 */
export class Engine {
  index = 0;
  status: Status = 'idle';
  remaining: number | null = null;
  total: number | null = null;
  elapsed = 0;
  dir: 'fwd' | 'back' = 'fwd';

  constructor(
    public steps: Step[],
    public opts: { autoplay: boolean; loop: boolean },
    private ev: EngineEvents = {},
  ) {
    this.load(0);
  }

  /** Where a loop starts over: past the one-time lead-in. */
  get loopStart(): number {
    const s = this.steps[0];
    return s?.kind === 'rest' && s.leadIn && this.steps.length > 1 ? 1 : 0;
  }

  get step(): Step | undefined {
    return this.steps[this.index];
  }

  /** Waiting for the user: manual step, or held at zero. */
  get awaiting(): boolean {
    return this.remaining === null || (this.remaining <= 0 && !this.opts.autoplay);
  }

  start(index = this.index): void {
    if (this.steps.length === 0) return;
    this.status = 'running';
    this.enter(clamp(index, 0, this.steps.length - 1), false, 'fwd');
  }

  pause(): void {
    if (this.status === 'running') this.status = 'paused';
  }

  resume(): void {
    if (this.status === 'paused') this.status = 'running';
  }

  toggle(): void {
    if (this.status === 'idle') this.start();
    else if (this.status === 'running') this.pause();
    else if (this.status === 'paused') this.resume();
    else if (this.status === 'finished') this.restart(true);
  }

  next(auto = false): void {
    if (this.status === 'idle') this.status = 'running';
    if (this.status === 'finished') return;
    if (this.index + 1 < this.steps.length) {
      this.enter(this.index + 1, auto, 'fwd');
    } else if (this.opts.loop) {
      this.enter(this.loopStart, auto, 'fwd');
    } else {
      this.status = 'finished';
      this.ev.finish?.();
    }
  }

  prev(): void {
    if (this.status === 'finished') {
      this.status = 'paused';
      this.enter(this.steps.length - 1, false, 'back');
      return;
    }
    if (this.status === 'idle') this.status = 'running';
    this.enter(Math.max(0, this.index - 1), false, 'back');
  }

  /** Back to the start screen (or straight into playing). */
  restart(play = false): void {
    this.status = 'idle';
    this.load(0);
    if (play) this.start(0);
  }

  /** +30s on the current step only; the deck is not modified. */
  extend(sec = 30): void {
    if (this.remaining === null || this.total === null || this.status === 'finished') return;
    this.remaining = Math.max(0, this.remaining) + sec;
    this.total += sec;
  }

  tick(dt: number): void {
    if (this.status !== 'running') return;
    this.elapsed += dt;
    if (this.remaining === null || this.remaining <= 0) return;
    const before = this.remaining;
    this.remaining -= dt;
    for (const n of [3, 2, 1]) if (before > n && this.remaining <= n) this.ev.countdown?.(n);
    if (this.remaining <= 0) {
      const over = -this.remaining;
      this.remaining = 0;
      if (this.opts.autoplay) {
        this.next(true);
        // Keep the beat: the frame that ran past zero counts toward the next step.
        if (this.status === 'running' && this.remaining !== null && this.remaining > 0) {
          this.remaining = Math.max(0.001, this.remaining - over);
        }
      } else this.ev.timeUp?.();
    }
  }

  /** Seconds left in the whole session (manual steps count as 0). */
  timeLeft(): number {
    let t = Math.max(0, this.remaining ?? 0);
    for (let i = this.index + 1; i < this.steps.length; i++) t += this.steps[i]!.duration ?? 0;
    return t;
  }

  private load(i: number): void {
    this.index = i;
    const d = this.steps[i]?.duration ?? null;
    this.remaining = d;
    this.total = d;
    this.elapsed = 0;
  }

  private enter(i: number, auto: boolean, dir: 'fwd' | 'back'): void {
    this.dir = dir;
    this.load(i);
    const step = this.steps[i];
    if (step) this.ev.enter?.(step, i, auto);
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
