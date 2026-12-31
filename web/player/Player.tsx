import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Deck } from '../../shared/schema';
import { cardTitle } from '../../shared/schema';
import { buildTimeline, formatClock, formatDuration, totals, type Step } from '../../shared/timeline';
import { api, ApiError } from '../api';
import { sideLabel, StepView } from '../slide/StepView';
import { Cues } from './audio';
import { Engine } from './engine';
import { useWakeLock } from './useWakeLock';

const HIDE_AFTER_MS = 3500;
const RESUME_WINDOW_MS = 6 * 3600 * 1000;

export function PlayerPage() {
  const { id = '' } = useParams();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get(id).then(setDeck, (e: ApiError) => setError(e.message));
  }, [id]);

  if (error)
    return (
      <div className="page">
        <div className="banner error">{error}</div>
        <p>
          <Link to="/">← Back to all decks</Link>
        </p>
      </div>
    );
  if (!deck) return <div className="page muted">Loading…</div>;
  return <Player deck={deck} />;
}

function speechFor(step: Step): string {
  if (step.kind === 'rest') {
    const side = step.nextSide ? `, ${sideLabel(step.nextSide).toLowerCase()}` : '';
    return `${step.label}. Next: ${cardTitle(step.next)}${side}`;
  }
  if (step.card.layout === 'title') return step.card.title;
  if (step.card.layout !== 'exercise') return '';
  return step.side ? `${step.card.title}, ${sideLabel(step.side).toLowerCase()}` : step.card.title;
}

function Player({ deck }: { deck: Deck }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const s = deck.settings;
  const steps = useMemo(() => buildTimeline(deck.cards, s), [deck, s]);
  const [, render] = useReducer((n: number) => n + 1, 0);
  const cues = useRef(new Cues()).current;
  const [muted, setMuted] = useState(cues.muted);
  const resumeKey = `ss.pos.${deck.id}`;

  const engine = useRef<Engine | null>(null);
  if (!engine.current) {
    engine.current = new Engine(steps, { autoplay: s.autoplay, loop: s.loop }, {
      enter: (step, index, auto) => {
        if (auto && s.beeps) cues.advance();
        if (s.speak) cues.speak(speechFor(step));
        localStorage.setItem(resumeKey, JSON.stringify({ index, at: Date.now() }));
      },
      countdown: () => s.beeps && cues.tick(),
      timeUp: () => s.beeps && cues.timeUp(),
      finish: () => {
        cues.finish();
        localStorage.removeItem(resumeKey);
      },
    });
  }
  const e = engine.current;

  // ?card=N (1-based) jumps to that card, e.g. "play from here" in the editor.
  const startAt = useMemo(() => {
    const n = Number(params.get('card'));
    if (!n) return null;
    const i = steps.findIndex((st) => st.kind === 'card' && st.cardIndex === n - 1);
    return i >= 0 ? i : null;
  }, [params, steps]);

  const saved = useMemo(() => {
    try {
      const v = JSON.parse(localStorage.getItem(resumeKey) ?? 'null') as { index: number; at: number } | null;
      return v && v.index > 0 && v.index < steps.length && Date.now() - v.at < RESUME_WINDOW_MS ? v : null;
    } catch {
      return null;
    }
  }, [resumeKey, steps.length]);

  const wake = useWakeLock(e.status === 'running');

  // --- clock: real elapsed time, so a throttled tab doesn't drift
  useEffect(() => {
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      e.tick((now - last) / 1000);
      last = now;
      render();
    }, 100);
    return () => clearInterval(t);
  }, [e]);

  // --- auto-hiding controls
  const [hudVisible, setHudVisible] = useState(true);
  const hideTimer = useRef<number | undefined>(undefined);
  const poke = useCallback(() => {
    setHudVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setHudVisible(false), HIDE_AFTER_MS);
  }, []);
  const showHud = hudVisible || e.status !== 'running';

  const act = useCallback(
    (fn: () => void) => {
      cues.unlock();
      wake.kick();
      fn();
      poke();
      render();
    },
    [cues, wake, poke],
  );

  const exit = useCallback(() => nav('/'), [nav]);
  const toggleMute = useCallback(() => {
    cues.setMuted(!cues.muted);
    setMuted(cues.muted);
  }, [cues]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const k = ev.key;
      if (k === ' ' || k === 'k') act(() => e.toggle());
      else if (k === 'ArrowRight' || k === 'PageDown' || k === 'l') act(() => e.next());
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'j') act(() => e.prev());
      else if (k === 'r' || k === 'R') act(() => e.restart());
      else if (k === 'm' || k === 'M') toggleMute();
      else if (k === '+' || k === '=') act(() => e.extend());
      else if (k === 'Escape') exit();
      else return;
      ev.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, e, exit, toggleMute]);

  // --- swipe left/right on touch
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (ev: React.TouchEvent) => {
    const t = ev.touches[0];
    if (t) touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (ev: React.TouchEvent) => {
    const start = touch.current;
    const t = ev.changedTouches[0];
    touch.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5) {
      act(() => (dx < 0 ? e.next() : e.prev()));
    }
  };

  const [dismissed, setDismissed] = useState(false);
  const { totalSeconds, manualStops } = totals(deck);
  // Sets you finish at your own pace make a countdown of the rest meaningless.
  const untimedWork = steps.some((st) => st.kind === 'card' && st.card.layout === 'exercise' && st.duration === null);
  const step = e.step;
  const clock = { remaining: e.remaining, total: e.total, elapsed: e.elapsed };
  const progress = steps.length ? ((e.status === 'finished' ? steps.length : e.index) / steps.length) * 100 : 0;
  const currentCardStep = step?.kind === 'card' ? step : null;
  const cardPos = step ? (step.kind === 'card' ? step.cardIndex + 1 : null) : null;

  if (steps.length === 0) {
    return (
      <div className="page">
        <div className="banner">This deck has no cards yet.</div>
        <p className="row">
          <Link className="btn primary" to={`/d/${deck.id}/edit`}>
            Add cards
          </Link>
          <Link className="btn" to="/">
            Back
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="player" onPointerMove={poke} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <video ref={wake.videoRef} className="keepawake" src="/keepawake.mp4" muted playsInline loop aria-hidden />
      <div className="progress">
        <i style={{ width: `${progress}%` }} />
      </div>

      <div
        className="stage"
        onClick={(ev) => {
          if ((ev.target as HTMLElement).closest('button, a, .overlay, .banner')) return;
          if (showHud && e.status === 'running') setHudVisible(false);
          else poke();
        }}
      >
        {step && (
          <div
            key={`${e.index}-${e.status === 'idle'}`}
            className={`slide-wrap tx-${s.transition} ${e.dir}`}
            style={{ position: 'absolute', inset: 0 }}
          >
            <StepView deckId={deck.id} step={step} clock={clock} showNotes={s.showNotes} />
          </div>
        )}

        <div className={`topctl ${showHud ? '' : 'hidden'}`}>
          <button className="icon" onClick={toggleMute} title="Mute (M)" aria-label={muted ? 'Unmute' : 'Mute'}>
            <SpeakerIcon muted={muted} />
          </button>
          <Link className="btn icon" to={`/d/${deck.id}/edit`} title="Edit" aria-label="Edit deck">
            ✎
          </Link>
          <button className="icon" onClick={exit} title="Exit (Esc)" aria-label="Exit">
            ✕
          </button>
        </div>

        {e.status !== 'idle' && !wake.supported && !dismissed && (s.autoplay || totalSeconds > 0) && (
          <div className="banner warn">
            <span>
              Screen-awake is limited over plain http. If the screen dims, open this over HTTPS or localhost.
            </span>
            <span className="spacer" />
            <button className="sm" onClick={() => setDismissed(true)}>
              OK
            </button>
          </div>
        )}

        {e.status === 'idle' && (
          <div className="overlay">
            <div className="box">
              <h1>{deck.title}</h1>
              <div className="facts">
                {deck.cards.length} cards
                {totalSeconds > 0 && <> · {formatDuration(totalSeconds)}</>}
                {manualStops > 0 && <> · {manualStops} manual {manualStops === 1 ? 'stop' : 'stops'}</>}
                {s.rounds > 1 && <> · {s.rounds} rounds</>}
              </div>
              {deck.description && <p className="muted">{deck.description}</p>}
              <button className="primary big-play" onClick={() => act(() => e.start(startAt ?? 0))} autoFocus>
                ▶ {startAt !== null ? `Play from card ${params.get('card')}` : 'Play'}
              </button>
              {saved && startAt === null && (
                <button onClick={() => act(() => e.start(saved.index))}>
                  Resume at {stepName(steps[saved.index]!)}
                </button>
              )}
              <div className="subtle" style={{ fontSize: '0.85rem' }}>
                Space play/pause · ← → prev/next · M mute · Esc exit
              </div>
            </div>
          </div>
        )}

        {e.status === 'finished' && (
          <div className="overlay">
            <div className="box">
              <h1>Finished 🎉</h1>
              <div className="facts">{deck.title}</div>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button className="primary big-play" onClick={() => act(() => e.restart(true))}>
                  ↻ Again
                </button>
                <Link className="btn" to="/">
                  All decks
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`hud ${showHud ? '' : 'hidden'}`}>
        <div className="status">
          {cardPos !== null ? `Card ${cardPos}/${deck.cards.length}` : step?.kind === 'rest' ? step.label : ''}
          {s.rounds > 1 && step && ` · Round ${step.round}/${s.rounds}`}
          {s.autoplay && !s.loop && !untimedWork && totalSeconds > 0 && ` · ${formatClock(e.timeLeft())} left`}
          {e.status === 'paused' && ' · Paused'}
          {e.status === 'running' && e.awaiting && currentCardStep && ' · Tap ▶▶ when ready'}
        </div>
        <div className="controls">
          <button onClick={() => act(() => e.restart())} title="Restart (R)" aria-label="Restart">
            ↺
          </button>
          <button onClick={() => act(() => e.prev())} title="Previous (←)" aria-label="Previous">
            ◀◀
          </button>
          <button className="primary play" onClick={() => act(() => e.toggle())} title="Play/pause (Space)" aria-label="Play or pause">
            {e.status === 'running' ? '❚❚' : '▶'}
          </button>
          <button onClick={() => act(() => e.next())} title="Next (→)" aria-label="Next">
            ▶▶
          </button>
          <button onClick={() => act(() => e.extend())} disabled={e.remaining === null} title="+30 seconds (+)" aria-label="Add 30 seconds">
            +30s
          </button>
        </div>
      </div>
    </div>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor" />
      {muted ? <path d="m23 9-6 6M17 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
    </svg>
  );
}

function stepName(st: Step): string {
  return st.kind === 'rest' ? st.label : cardTitle(st.card) || 'card';
}
