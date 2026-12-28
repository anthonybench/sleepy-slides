import { useCallback, useEffect, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { blankCard, CATEGORIES, CATEGORY_LABEL, cardImage, cardTitle, Deck, newId, type Card, type Category, type Layout } from '../../shared/schema';
import { formatClock, formatDuration, totals, type Step } from '../../shared/timeline';
import { api, ApiError, mediaUrl } from '../api';
import { StepView } from '../slide/StepView';
import { CardForm, LAYOUT_LABEL } from './CardForm';
import { Check, NumberField, swap } from './fields';

export function EditorPage() {
  const { id = '' } = useParams();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    api.get(id).then(setDeck, setError);
  }, [id]);

  if (error) {
    const details = Array.isArray(error.details) ? (error.details as string[]) : [];
    return (
      <div className="page">
        <div className="banner error">{error.message}</div>
        {details.length > 0 && (
          <>
            <p className="muted">
              Fix these in <code>{id}/deck.json</code> in the data folder, then reload:
            </p>
            <ul>
              {details.map((d, i) => (
                <li key={i}>
                  <code>{d}</code>
                </li>
              ))}
            </ul>
          </>
        )}
        <p>
          <Link to="/">← All decks</Link>
        </p>
      </div>
    );
  }
  if (!deck) return <div className="page muted">Loading…</div>;
  return <Editor initial={deck} />;
}

function Editor({ initial }: { initial: Deck }) {
  const nav = useNavigate();
  const [deck, setDeck] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [selId, setSelId] = useState<string | null>(initial.cards[0]?.id ?? null);
  const [assets, setAssets] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const dirty = JSON.stringify(deck) !== JSON.stringify(saved);

  const loadAssets = useCallback(() => {
    api.assets(deck.id).then(setAssets, () => undefined);
  }, [deck.id]);
  useEffect(loadAssets, [loadAssets]);

  // Warn before leaving with unsaved changes (tab close and in-app navigation).
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state === 'blocked') {
      if (confirm('You have unsaved changes. Leave anyway?')) blocker.proceed();
      else blocker.reset();
    }
  }, [blocker]);

  const save = useCallback(
    async (force = false) => {
      const check = Deck.safeParse(deck);
      if (!check.success) {
        setErrors(check.error.issues.map((i) => `${describePath(deck, i.path)}: ${i.message}`));
        return;
      }
      setSaving(true);
      setErrors([]);
      try {
        const next = await api.save(check.data, force);
        setDeck(next);
        setSaved(next);
      } catch (e) {
        const err = e as ApiError;
        if (err.status === 412) {
          if (confirm('This deck changed somewhere else since you opened it.\n\nOK = overwrite with your version\nCancel = keep editing (reload the page to get theirs)')) {
            setSaving(false);
            return save(true);
          }
        } else {
          setErrors([err.message, ...(Array.isArray(err.details) ? (err.details as string[]) : [])]);
        }
      } finally {
        setSaving(false);
      }
    },
    [deck],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const s = deck.settings;
  const setSettings = (patch: Partial<Deck['settings']>) => setDeck((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const setCards = (fn: (cs: Card[]) => Card[]) => setDeck((d) => ({ ...d, cards: fn(d.cards) }));
  const sel = deck.cards.find((c) => c.id === selId) ?? null;
  const selIdx = sel ? deck.cards.indexOf(sel) : -1;

  const addCard = (layout: Layout) => {
    const c = blankCard(layout, layout === 'exercise' ? s.defaultDuration : null);
    setCards((cs) => (selIdx >= 0 ? [...cs.slice(0, selIdx + 1), c, ...cs.slice(selIdx + 1)] : [...cs, c]));
    setSelId(c.id);
  };

  const { totalSeconds, manualStops } = totals(deck);

  const remove = async () => {
    if (!confirm(`Delete “${deck.title}”? It moves to the data folder's .trash, so it can be recovered there.`)) return;
    await api.remove(deck.id);
    setSaved(deck); // so the blocker doesn't fire
    nav('/');
  };

  const previewStep: Step | null = sel ? { kind: 'card', card: sel, cardIndex: selIdx, side: sel.layout === 'exercise' && sel.sides ? 'left' : null, round: 1, duration: sel.duration } : null;
  const clock = { remaining: sel?.duration ?? null, total: sel?.duration ?? null, elapsed: 0 };

  return (
    <div className="editor">
      <aside className="side">
        <div className="side-head">
          <Link className="btn ghost sm" to="/" aria-label="All decks">
            ←
          </Link>
          <strong style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{deck.title || 'Untitled'}</strong>
          <Link className="btn sm" to={`/d/${deck.id}`}>
            ▶ Play
          </Link>
        </div>
        <div className="side-scroll">
          <details className="panel" open={initial.cards.length === 0}>
            <summary>Deck settings</summary>
            <label className="field">
              Title
              <input value={deck.title} onChange={(e) => setDeck({ ...deck, title: e.target.value })} />
            </label>
            <label className="field">
              Description
              <textarea rows={3} value={deck.description} onChange={(e) => setDeck({ ...deck, description: e.target.value })} />
            </label>
            <label className="field">
              Category
              <select value={deck.category} onChange={(e) => setDeck({ ...deck, category: e.target.value as Category })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Transition
              <select value={s.transition} onChange={(e) => setSettings({ transition: e.target.value as Deck['settings']['transition'] })}>
                <option value="none">None</option>
                <option value="fade">Fade</option>
                <option value="slide">Slide</option>
                <option value="zoom">Zoom</option>
              </select>
            </label>
            <Check label="Autoplay" hint="Move on when a card's timer runs out" checked={s.autoplay} onChange={(autoplay) => setSettings({ autoplay })} />
            <Check label="Loop" hint="Start over after the last card" checked={s.loop} onChange={(loop) => setSettings({ loop })} />
            <Check label="Beeps" hint="3-2-1 countdown and chimes" checked={s.beeps} onChange={(beeps) => setSettings({ beeps })} />
            <Check label="Speak" hint="Read out exercise names and “next up”" checked={s.speak} onChange={(speak) => setSettings({ speak })} />
            <Check label="Show notes" hint="Card notes appear small while playing" checked={s.showNotes} onChange={(showNotes) => setSettings({ showNotes })} />
            <div className="form-grid">
              <NumberField label="Rounds" value={s.rounds} min={1} max={20} onChange={(rounds) => setSettings({ rounds })} />
              <NumberField label="Rest between (s)" value={s.restSeconds} max={600} onChange={(restSeconds) => setSettings({ restSeconds })} hint="Between exercises" />
              <NumberField label="Round rest (s)" value={s.roundRestSeconds} max={1800} onChange={(roundRestSeconds) => setSettings({ roundRestSeconds })} />
              <NumberField label="Switch sides (s)" value={s.switchSeconds} max={60} onChange={(switchSeconds) => setSettings({ switchSeconds })} />
              <NumberField label="Get ready (s)" value={s.leadInSeconds} max={60} onChange={(leadInSeconds) => setSettings({ leadInSeconds })} />
              <NumberField
                label="New card default (s)"
                value={s.defaultDuration ?? 0}
                max={86400}
                onChange={(n) => setSettings({ defaultDuration: n > 0 ? n : null })}
                hint="0 = wait for me"
              />
            </div>
            <label className="field">
              Gallery cover
              <select value={deck.cover ?? ''} onChange={(e) => setDeck({ ...deck, cover: e.target.value || null })}>
                <option value="">First image in the deck</option>
                {assets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              <button className="danger sm" onClick={remove}>
                Delete deck
              </button>
            </div>
          </details>

          <div className="row muted" style={{ fontSize: '0.9rem' }}>
            {deck.cards.length} cards · {formatDuration(totalSeconds)}
            {manualStops > 0 && ` + ${manualStops} manual ${manualStops === 1 ? 'stop' : 'stops'}`}
          </div>

          <div className="card-list">
            {deck.cards.map((c, i) => {
              const img = cardImage(c);
              return (
                <div key={c.id} className={`card-row ${c.id === selId ? 'sel' : ''}`} onClick={() => setSelId(c.id)}>
                  <span className="idx">{i + 1}</span>
                  <span className="thumb">{img ? <img src={mediaUrl(deck.id, img)} alt="" /> : c.layout.slice(0, 4)}</span>
                  <span className="name">{cardTitle(c) || <span className="subtle">{LAYOUT_LABEL[c.layout]}</span>}</span>
                  <span className="dur">
                    {c.duration === null ? 'wait' : formatClock(c.duration)}
                    {c.layout === 'exercise' && c.sides && ' ×2'}
                  </span>
                  {c.id === selId && (
                    <span className="rowbtns" onClick={(e) => e.stopPropagation()}>
                      <button className="sm icon ghost" disabled={i === 0} onClick={() => setCards((cs) => swap(cs, i, i - 1))} aria-label="Move up">
                        ↑
                      </button>
                      <button className="sm icon ghost" disabled={i === deck.cards.length - 1} onClick={() => setCards((cs) => swap(cs, i, i + 1))} aria-label="Move down">
                        ↓
                      </button>
                      <button
                        className="sm icon ghost"
                        aria-label="Duplicate"
                        onClick={() => {
                          const copy = { ...c, id: newId() } as Card;
                          setCards((cs) => [...cs.slice(0, i + 1), copy, ...cs.slice(i + 1)]);
                          setSelId(copy.id);
                        }}
                      >
                        ⧉
                      </button>
                      <button
                        className="sm icon ghost danger"
                        aria-label="Delete card"
                        onClick={() => {
                          setCards((cs) => cs.filter((x) => x.id !== c.id));
                          setSelId(deck.cards[i + 1]?.id ?? deck.cards[i - 1]?.id ?? null);
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="row add-row">
            <span className="muted" style={{ fontSize: '0.9rem' }}>
              Add:
            </span>
            {(['exercise', 'text', 'title', 'image'] as const).map((l) => (
              <button key={l} className="sm" onClick={() => addCard(l)}>
                + {l}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="savebar">
          <button className="primary" onClick={() => save()} disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
          {dirty ? (
            <span className="row muted">
              <span className="dirty-dot" /> Unsaved changes
            </span>
          ) : (
            <span className="subtle">Saved</span>
          )}
          <span className="spacer" />
          {sel && (
            <Link className="btn sm" to={`/d/${deck.id}?card=${selIdx + 1}`} onClick={(e) => dirty && !confirm('Play without saving?') && e.preventDefault()}>
              ▶ Play from here
            </Link>
          )}
        </div>
        {errors.length > 0 && (
          <div className="banner error" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        )}

        {sel && previewStep ? (
          <>
            <div className="previews">
              <div className="preview">
                <div className="stage">
                  <StepView deckId={deck.id} step={previewStep} clock={clock} showNotes={s.showNotes} />
                </div>
              </div>
              <div className="preview portrait" style={{ height: 'min(46vh, 520px)' }}>
                <div className="stage">
                  <StepView deckId={deck.id} step={previewStep} clock={clock} showNotes={s.showNotes} />
                </div>
              </div>
            </div>
            <CardForm
              key={sel.id}
              deckId={deck.id}
              card={sel}
              assets={assets}
              onAssetsChanged={loadAssets}
              defaultDuration={s.defaultDuration}
              onChange={(c) => setCards((cs) => cs.map((x) => (x.id === c.id ? c : x)))}
            />
          </>
        ) : (
          <div className="panel muted">No card selected. Add one from the list.</div>
        )}
      </main>
    </div>
  );
}

/** "cards.3.title" → "Card 4 (Squat) → title" */
function describePath(deck: Deck, path: PropertyKey[]): string {
  if (path[0] === 'cards' && typeof path[1] === 'number') {
    const c = deck.cards[path[1]];
    return `Card ${path[1] + 1}${c ? ` (${cardTitle(c) || c.layout})` : ''} → ${path.slice(2).join('.')}`;
  }
  return path.join('.') || 'deck';
}
