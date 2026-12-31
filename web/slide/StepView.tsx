import { useState } from 'react';
import { cardImage, cardTitle, type Card } from '../../shared/schema';
import { formatClock, type Side, type Step } from '../../shared/timeline';
import { mediaUrl } from '../api';

/** What the timer shows. `remaining` null = the step waits for the user. */
export interface Clock {
  remaining: number | null;
  total: number | null;
  /** Seconds since the step started (for manual steps). */
  elapsed: number;
}

export function sideLabel(side: Side): string {
  return side === 'left' ? 'Left side' : side === 'right' ? 'Right side' : '';
}

function Timer({ clock, compact, small }: { clock: Clock; compact?: boolean; small?: boolean }) {
  if (clock.remaining === null || clock.total === null) {
    if (compact) return null;
    return (
      <div className="timer manual">
        <div className="clock">{formatClock(clock.elapsed)}</div>
      </div>
    );
  }
  const r = clock.remaining;
  const pct = Math.max(0, Math.min(100, (1 - r / clock.total) * 100));
  const cls = r <= 0 ? 'done' : r <= 3.05 ? 'final' : '';
  return (
    <div className={`timer ${cls} ${small ? 'small' : ''}`} role="timer" aria-live="off">
      <div className="clock">{formatClock(r)}</div>
      <div className="bar">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Figure({ deckId, src, alt }: { deckId: string; src: string | null; alt: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <div className="fig empty">{src ? 'image missing' : ''}</div>;
  return (
    <div className="fig">
      <img src={mediaUrl(deckId, src)} alt={alt} onError={() => setBroken(true)} draggable={false} />
    </div>
  );
}

function CardBody({ deckId, card, side, clock, showNotes }: { deckId: string; card: Card; side: Side; clock: Clock; showNotes: boolean }) {
  const notes = showNotes && card.notes ? <div className="notes">{card.notes}</div> : null;
  switch (card.layout) {
    case 'exercise':
      return (
        <div className="slide exercise">
          <Figure deckId={deckId} src={card.image} alt={card.title} />
          <div className="info">
            <h1>
              {card.title} {side && <span className="side-badge">{sideLabel(side)}</span>}
            </h1>
            {card.reps && <div className="reps">{card.reps}</div>}
            <Timer clock={clock} compact={!!card.reps} />
            {card.cues.length > 0 && (
              <ul className="cues">
                {card.cues.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
            {notes}
          </div>
        </div>
      );
    case 'title':
      return (
        <div className="slide title">
          <h1>{card.title}</h1>
          {card.subtitle && <div className="subtitle">{card.subtitle}</div>}
          {card.duration !== null && (
            <div style={{ width: 'min(60%, 600px)' }}>
              <Timer clock={clock} />
            </div>
          )}
          {notes}
        </div>
      );
    case 'text':
      return (
        <div className={`slide text size-${card.size} ${card.align === 'center' ? 'center' : ''}`}>
          {card.title && <h2>{card.title}</h2>}
          <div className="body">{card.body}</div>
          {card.duration !== null && (
            <div className="timer-inline">
              <Timer clock={clock} small />
            </div>
          )}
          {notes}
        </div>
      );
    case 'image':
      return (
        <div className="slide image">
          {card.title && <h1>{card.title}</h1>}
          <Figure deckId={deckId} src={card.image} alt={card.caption || card.title} />
          {card.caption && <div className="caption">{card.caption}</div>}
          {card.duration !== null && <Timer clock={clock} />}
          {notes}
        </div>
      );
  }
}

export function StepView({ deckId, step, clock, showNotes = false }: { deckId: string; step: Step; clock: Clock; showNotes?: boolean }) {
  if (step.kind === 'card') {
    return <CardBody deckId={deckId} card={step.card} side={step.side} clock={clock} showNotes={showNotes} />;
  }
  const img = cardImage(step.next);
  return (
    <div className="slide rest">
      <div className="label">{step.label}</div>
      <Timer clock={clock} />
      <div className="next">
        {img && <img src={mediaUrl(deckId, img)} alt="" draggable={false} />}
        <div className="what">
          <div className="kicker">Next up</div>
          <div className="name">
            {cardTitle(step.next)}
            {step.nextSide && <span className="muted"> · {sideLabel(step.nextSide)}</span>}
          </div>
          {step.next.layout === 'exercise' && step.next.reps && <div className="next-reps">{step.next.reps}</div>}
        </div>
      </div>
    </div>
  );
}
