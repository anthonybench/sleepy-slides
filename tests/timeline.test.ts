import { describe, expect, it } from 'vitest';
import { blankCard, DeckSettings, type Card } from '../shared/schema';
import { buildTimeline, formatClock, totals } from '../shared/timeline';

const ex = (title: string, duration: number | null, sides = false): Card => ({ ...(blankCard('exercise', duration) as Extract<Card, { layout: 'exercise' }>), title, sides });
const settings = (p: Partial<DeckSettings> = {}) => DeckSettings.parse(p);

describe('buildTimeline', () => {
  it('inserts rests only between exercises', () => {
    const cards = [blankCard('title', null), ex('a', 30), ex('b', 30)];
    const steps = buildTimeline(cards, settings({ restSeconds: 10 }));
    expect(steps.map((s) => (s.kind === 'rest' ? s.label : s.card.layout))).toEqual(['title', 'exercise', 'Rest', 'exercise']);
  });

  it('plays both sides with a switch rest in between', () => {
    const steps = buildTimeline([ex('a', 20, true)], settings({ switchSeconds: 5 }));
    expect(steps.map((s) => (s.kind === 'card' ? s.side : s.label))).toEqual(['left', 'Switch sides', 'right']);
  });

  it('repeats rounds with round rests and a lead-in', () => {
    const steps = buildTimeline([ex('a', 30), ex('b', 30)], settings({ rounds: 2, roundRestSeconds: 60, leadInSeconds: 5 }));
    expect(steps.map((s) => (s.kind === 'rest' ? s.label : `${s.card.title}${s.round}`))).toEqual(['Get ready', 'a1', 'b1', 'Round 1 done', 'a2', 'b2']);
  });

  it('7-minute workout comes out just under 8 minutes', () => {
    const cards = Array.from({ length: 12 }, (_, i) => ex(`e${i}`, 30));
    expect(totals({ cards, settings: settings({ restSeconds: 10 }) }).totalSeconds).toBe(12 * 30 + 11 * 10);
  });

  it('counts null durations as manual stops', () => {
    expect(totals({ cards: [ex('a', null), ex('b', 30)], settings: settings({ rounds: 2 }) })).toEqual({ totalSeconds: 60, manualStops: 2 });
  });

  it('formats clocks', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(29.2)).toBe('0:30');
    expect(formatClock(3725)).toBe('1:02:05');
  });
});
