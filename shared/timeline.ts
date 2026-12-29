import type { Card, Deck, DeckSettings } from './schema.js';

/**
 * The player never walks `deck.cards` directly. It walks a flat list of steps
 * expanded from the cards and settings: rounds, automatic rests, both sides of
 * an exercise, a lead-in. Derived, never stored.
 */
export type Side = 'left' | 'right' | null;

export type Step =
  | { kind: 'card'; card: Card; cardIndex: number; side: Side; round: number; duration: number | null }
  | {
      kind: 'rest';
      label: string;
      round: number;
      duration: number;
      /** What comes after the rest, for the "next up" preview. */
      next: Card;
      nextSide: Side;
      /** The one-time "Get ready" before the first card; a looping deck skips it on repeats. */
      leadIn?: true;
    };

export function buildTimeline(cards: Card[], s: DeckSettings): Step[] {
  const steps: Step[] = [];
  if (cards.length === 0) return steps;

  const firstCard = cards[0]!;
  if (s.leadInSeconds > 0) {
    steps.push({
      kind: 'rest',
      label: 'Get ready',
      leadIn: true,
      round: 1,
      duration: s.leadInSeconds,
      next: firstCard,
      nextSide: sidesOf(firstCard)[0]!,
    });
  }

  for (let round = 1; round <= s.rounds; round++) {
    cards.forEach((card, cardIndex) => {
      const sides = sidesOf(card);
      sides.forEach((side, i) => {
        if (i > 0 && s.switchSeconds > 0) {
          steps.push({ kind: 'rest', label: 'Switch sides', round, duration: s.switchSeconds, next: card, nextSide: side });
        }
        steps.push({ kind: 'card', card, cardIndex, side, round, duration: card.duration });
      });

      const next = cards[cardIndex + 1];
      // Automatic rests sit only between two exercises, so an intro or a
      // closing title card never gets a rest glued to it.
      if (next && s.restSeconds > 0 && card.layout === 'exercise' && next.layout === 'exercise') {
        steps.push({ kind: 'rest', label: 'Rest', round, duration: s.restSeconds, next, nextSide: sidesOf(next)[0]! });
      }
    });

    if (round < s.rounds && s.roundRestSeconds > 0) {
      steps.push({
        kind: 'rest',
        label: `Round ${round} done`,
        round,
        duration: s.roundRestSeconds,
        next: firstCard,
        nextSide: sidesOf(firstCard)[0]!,
      });
    }
  }
  return steps;
}

function sidesOf(card: Card): Side[] {
  return card.layout === 'exercise' && card.sides ? ['left', 'right'] : [null];
}

export function totals(deck: Pick<Deck, 'cards' | 'settings'>): { totalSeconds: number; manualStops: number } {
  let totalSeconds = 0;
  let manualStops = 0;
  for (const st of buildTimeline(deck.cards, deck.settings)) {
    if (st.duration === null) manualStops++;
    else totalSeconds += st.duration;
  }
  return { totalSeconds, manualStops };
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

export function formatDuration(sec: number): string {
  if (sec <= 0) return '0 min';
  if (sec < 60) return `${sec}s`;
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}
