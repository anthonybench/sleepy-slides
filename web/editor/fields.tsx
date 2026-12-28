import { useRef, useState } from 'react';
import { api, mediaUrl } from '../api';

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  hint,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  hint?: string;
  suffix?: string;
}) {
  return (
    <label className="field">
      {label}
      {suffix && <span className="field-hint">{suffix}</span>}
      <input
        type="number"
        inputMode="numeric"
        value={Number.isFinite(value) ? value : ''}
        min={min}
        max={max}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value));
          onChange(Number.isFinite(n) ? Math.min(max ?? Infinity, Math.max(min, n)) : min);
        }}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** Seconds, or null = "wait for me" (the card waits for you to advance). */
export function DurationField({
  label = 'Duration (seconds)',
  value,
  onChange,
  fallback = 30,
}: {
  label?: string;
  value: number | null;
  onChange: (v: number | null) => void;
  fallback?: number;
}) {
  const last = useRef(value ?? fallback);
  if (value !== null) last.current = value;
  return (
    <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <span className="muted" style={{ fontSize: '0.9rem' }}>
        {label}
      </span>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={86400}
          disabled={value === null}
          value={value ?? ''}
          placeholder="—"
          onChange={(e) => onChange(Math.max(1, Math.min(86400, Math.round(Number(e.target.value)) || 1)))}
          style={{ maxWidth: '8rem' }}
        />
        <label className="check">
          <input type="checkbox" checked={value === null} onChange={(e) => onChange(e.target.checked ? null : last.current)} />
          Wait for me
        </label>
      </div>
    </div>
  );
}

export function Check({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (b: boolean) => void; hint?: string }) {
  return (
    <label className="check" title={hint}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="field-hint" style={{ display: 'block' }}>{hint}</span>}
      </span>
    </label>
  );
}

export function AssetField({
  deckId,
  value,
  onChange,
  assets,
  onAssetsChanged,
}: {
  deckId: string;
  value: string | null;
  onChange: (src: string | null) => void;
  assets: string[];
  onAssetsChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setErr(null);
    try {
      const src = await api.upload(deckId, file);
      onAssetsChanged();
      onChange(src);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <span className="muted" style={{ fontSize: '0.9rem' }}>
        Image
      </span>
      <div className="row">
        <button type="button" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Uploading…' : '⬆ Upload image'}
        </button>
        {value && (
          <button type="button" className="ghost" onClick={() => onChange(null)}>
            Remove from card
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = '';
          }}
        />
      </div>
      {err && <div className="error-text">{err}</div>}
      {value && !assets.includes(value) && <div className="error-text">“{value}” is not in this deck’s assets.</div>}
      {assets.length > 0 && (
        <div className="asset-picker">
          {assets.map((a) => (
            <button type="button" key={a} className={a === value ? 'on' : ''} onClick={() => onChange(a)} title={a}>
              <img src={mediaUrl(deckId, a)} alt={a} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ListField({ label, items, onChange, max = 8, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; max?: number; placeholder?: string }) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  return (
    <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      <span className="muted" style={{ fontSize: '0.9rem' }}>
        {label}
      </span>
      <div className="cue-list">
        {items.map((c, i) => (
          <div className="row" key={i}>
            <input value={c} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} aria-label={`${label} ${i + 1}`} />
            <button type="button" className="sm icon ghost" disabled={i === 0} onClick={() => onChange(swap(items, i, i - 1))} aria-label="Move up">
              ↑
            </button>
            <button type="button" className="sm icon ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
              ✕
            </button>
          </div>
        ))}
      </div>
      {items.length < max && (
        <button type="button" className="sm" style={{ alignSelf: 'flex-start' }} onClick={() => onChange([...items, ''])}>
          + Add
        </button>
      )}
    </div>
  );
}

export function swap<T>(arr: T[], i: number, j: number): T[] {
  if (j < 0 || j >= arr.length) return arr;
  const out = arr.slice();
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}
