import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES, CATEGORY_LABEL, type Category, type DeckSummary } from '../../shared/schema';
import { formatDuration } from '../../shared/timeline';
import { api, ApiError, mediaUrl } from '../api';
import { useTheme } from '../theme/useTheme';

export function Gallery() {
  const nav = useNavigate();
  const theme = useTheme();
  const [decks, setDecks] = useState<DeckSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | null>(() => (sessionStorage.getItem('ss.cat') as Category | null) || null);
  const pickCat = (c: Category | null) => {
    setCat(c);
    if (c) sessionStorage.setItem('ss.cat', c);
    else sessionStorage.removeItem('ss.cat');
  };

  const load = () => api.list().then(setDecks, (e: ApiError) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const d of decks ?? []) c[d.category] = (c[d.category] ?? 0) + 1;
    return c;
  }, [decks]);

  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (decks ?? []).filter((d) => {
      if (cat && d.category !== cat) return false;
      const hay = `${d.title} ${d.description}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [decks, q, cat]);

  const create = async () => {
    const title = prompt('Name the new deck');
    if (!title?.trim()) return;
    try {
      const d = await api.create(title.trim(), cat ?? undefined);
      nav(`/d/${d.id}/edit`);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const duplicate = async (id: string) => {
    try {
      const d = await api.duplicate(id);
      nav(`/d/${d.id}/edit`);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <img src="/icon.svg" alt="" /> Sleepy Slides
        </div>
        <span className="spacer" />
        <button className="ghost" onClick={theme.toggle} title="Switch theme">
          {theme.theme === 'dark' ? '☾ Dark' : '☀ Light'}
        </button>
        <button className="primary" onClick={create}>
          + New deck
        </button>
      </header>

      <div className="search">
        <input
          type="search"
          placeholder="Search decks…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search decks"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && shown.length === 1) nav(`/d/${shown[0]!.id}`);
          }}
        />
        <div className="chips" role="tablist" aria-label="Category">
          <button role="tab" aria-selected={cat === null} className={`chip ${cat === null ? 'on' : ''}`} onClick={() => pickCat(null)}>
            All <span className="count">{decks?.length ?? ''}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={`chip cat-${c} ${cat === c ? 'on' : ''}`} onClick={() => pickCat(cat === c ? null : c)}>
              {CATEGORY_LABEL[c]} <span className="count">{counts[c] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <div className="banner error">{error}</div>}
      {!decks && !error && <p className="muted">Loading…</p>}

      <div className="grid">
        {shown.map((d) => (
          <article key={d.id} className="deck-card">
            <div className="actions">
              <Link className="btn sm" to={`/d/${d.id}/edit`} title="Edit">
                ✎ Edit
              </Link>
              {!d.invalid && (
                <button className="sm icon" onClick={() => duplicate(d.id)} title="Duplicate" aria-label={`Duplicate ${d.title}`}>
                  ⧉
                </button>
              )}
            </div>
            <div className={`cover cat-${d.category}`} aria-hidden>
              {d.cover ? <img src={mediaUrl(d.id, d.cover)} alt="" loading="lazy" /> : <span>{d.title.slice(0, 1).toUpperCase()}</span>}
            </div>
            <div className="body">
              <h3>
                <Link to={d.invalid ? `/d/${d.id}/edit` : `/d/${d.id}`}>{d.title}</Link>
              </h3>
              {d.invalid && <div className="badge-warn">⚠ deck.json has errors: open to see them</div>}
              {d.description && <div className="desc">{d.description}</div>}
              <div className="meta">
                <span className={`cat-label cat-${d.category}`}>{CATEGORY_LABEL[d.category]}</span> · {d.cardCount} {d.cardCount === 1 ? 'card' : 'cards'}
                {d.loop ? ' · loops' : d.totalSeconds > 0 && ` · ${formatDuration(d.totalSeconds)}`}
                {d.manualStops > 0 && ` · ${d.manualStops} manual`}
              </div>
            </div>
          </article>
        ))}
        {decks && !q && (
          <button className="deck-card new" onClick={create}>
            + New {cat ? CATEGORY_LABEL[cat].toLowerCase() : 'deck'}
          </button>
        )}
      </div>
      {decks && shown.length === 0 && q && <p className="muted">No decks match.</p>}
    </div>
  );
}
