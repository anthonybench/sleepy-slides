import { describe, expect, it, vi } from 'vitest';
import { blankCard, DeckSettings, type Card } from '../shared/schema';
import { buildTimeline } from '../shared/timeline';
import { Engine } from '../web/player/engine';

const ex = (title: string, duration: number | null): Card => ({ ...(blankCard('exercise', duration) as Extract<Card, { layout: 'exercise' }>), title });
const run = (e: Engine, sec: number) => {
  for (let t = 0; t < sec; t += 0.1) e.tick(0.1);
};

describe('Engine', () => {
  const steps = buildTimeline([ex('a', 5), ex('b', 5)], DeckSettings.parse({}));

  it('autoplays through and finishes', () => {
    const finish = vi.fn();
    const countdown = vi.fn();
    const e = new Engine(steps, { autoplay: true, loop: false }, { finish, countdown });
    e.start();
    run(e, 5.05);
    expect(e.index).toBe(1);
    expect(countdown).toHaveBeenCalledTimes(3);
    run(e, 5.05);
    expect(e.status).toBe('finished');
    expect(finish).toHaveBeenCalledOnce();
  });

  it('loops back to the start', () => {
    const e = new Engine(steps, { autoplay: true, loop: true });
    e.start();
    run(e, 10.2);
    expect(e.status).toBe('running');
    expect(e.index).toBe(0);
  });

  it('holds at zero when autoplay is off', () => {
    const timeUp = vi.fn();
    const e = new Engine(steps, { autoplay: false, loop: false }, { timeUp });
    e.start();
    run(e, 8);
    expect(e.index).toBe(0);
    expect(e.remaining).toBe(0);
    expect(e.awaiting).toBe(true);
    expect(timeUp).toHaveBeenCalledOnce();
    e.next();
    expect(e.index).toBe(1);
    expect(e.remaining).toBe(5);
  });

  it('waits on a null-duration card even with autoplay', () => {
    const e = new Engine(buildTimeline([ex('a', null), ex('b', 5)], DeckSettings.parse({})), { autoplay: true, loop: false });
    e.start();
    run(e, 30);
    expect(e.index).toBe(0);
    expect(e.elapsed).toBeGreaterThan(29);
  });

  it('pauses, extends and goes back', () => {
    const e = new Engine(steps, { autoplay: true, loop: false });
    e.start();
    run(e, 2);
    e.pause();
    run(e, 10);
    expect(e.index).toBe(0);
    e.extend();
    expect(Math.round(e.remaining!)).toBe(33);
    e.resume();
    e.next();
    e.prev();
    expect(e.index).toBe(0);
    expect(e.remaining).toBe(5);
    expect(e.dir).toBe('back');
  });
});
